import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { authenticate, AuthRequest, requireSuperAdmin, UserRole } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, requireSuperAdmin);

function normalizeRole(role: unknown): UserRole {
  if (role === 'super_admin' || role === 'admin' || role === 'user') return role;
  return 'user';
}

router.get('/', async (_req, res) => {
  const [rows] = await pool.query<any[]>(
    `SELECT u.id, u.name, u.login_id, u.role, u.permissions, u.is_active, u.created_at,
            COUNT(c.id) AS customer_count
     FROM users u
     LEFT JOIN customers c ON c.owner_user_id = u.id
     GROUP BY u.id
     ORDER BY FIELD(u.role, 'super_admin', 'admin', 'user'), u.created_at DESC`
  );

  res.json({
    users: rows.map((r) => ({
      ...r,
      is_active: Boolean(r.is_active),
      customer_count: Number(r.customer_count || 0),
      permissions: typeof r.permissions === 'string' ? JSON.parse(r.permissions) : r.permissions,
    })),
  });
});

router.post('/', async (req, res) => {
  const { name, login_id, password, role, permissions } = req.body as {
    name?: string;
    login_id?: string;
    password?: string;
    role?: UserRole;
    permissions?: Record<string, boolean>;
  };

  if (!name?.trim() || !login_id?.trim() || !password || password.length < 4) {
    res.status(400).json({ error: 'Name, login ID, and password (min 4 chars) are required' });
    return;
  }

  const normalizedLogin = login_id.trim();
  const [existing] = await pool.query<any[]>(`SELECT id FROM users WHERE login_id = ? LIMIT 1`, [
    normalizedLogin,
  ]);
  if (existing.length > 0) {
    res.status(409).json({ error: 'A user with this login ID already exists' });
    return;
  }

  const id = crypto.randomUUID();
  const hash = await bcrypt.hash(password, 10);
  const safeRole = normalizeRole(role);
  const defaultPerms =
    safeRole === 'super_admin' || safeRole === 'admin'
      ? { can_view_all_customers: true, can_export: true, can_delete: true, can_edit_settings: true }
      : {
          can_view_all_customers: Boolean(permissions?.can_view_all_customers),
          can_export: permissions?.can_export ?? true,
          can_delete: Boolean(permissions?.can_delete),
          can_edit_settings: Boolean(permissions?.can_edit_settings),
        };

  await pool.query(
    `INSERT INTO users (id, name, login_id, password_hash, role, permissions, is_active)
     VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
    [id, name.trim(), normalizedLogin, hash, safeRole, JSON.stringify(defaultPerms)]
  );

  res.status(201).json({
    user: {
      id,
      name: name.trim(),
      login_id: normalizedLogin,
      role: safeRole,
      permissions: defaultPerms,
      is_active: true,
    },
  });
});

router.patch('/:id', async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  const { name, login_id, role, is_active, permissions, new_password } = req.body as {
    name?: string;
    login_id?: string;
    role?: UserRole;
    is_active?: boolean;
    permissions?: Record<string, boolean>;
    new_password?: string;
  };

  const [rows] = await pool.query<any[]>(`SELECT * FROM users WHERE id = ? LIMIT 1`, [id]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  const current = rows[0];
  let nextLogin = current.login_id;
  if (login_id?.trim() && login_id.trim() !== current.login_id) {
    const [dup] = await pool.query<any[]>(
      `SELECT id FROM users WHERE login_id = ? AND id <> ? LIMIT 1`,
      [login_id.trim(), id]
    );
    if (dup.length > 0) {
      res.status(409).json({ error: 'Another user already uses this login ID' });
      return;
    }
    nextLogin = login_id.trim();
  }

  const nextName = name?.trim() || current.name;
  const nextRole = role ? normalizeRole(role) : current.role;
  const nextActive = typeof is_active === 'boolean' ? is_active : Boolean(current.is_active);

  if (id === req.user!.id && (!nextActive || nextRole !== 'super_admin')) {
    res.status(400).json({ error: 'You cannot disable or demote your own Super Admin account' });
    return;
  }

  const currentPerms =
    typeof current.permissions === 'string' ? JSON.parse(current.permissions) : current.permissions;
  const nextPerms =
    nextRole === 'super_admin' || nextRole === 'admin'
      ? { can_view_all_customers: true, can_export: true, can_delete: true, can_edit_settings: true }
      : permissions
        ? { ...currentPerms, ...permissions }
        : currentPerms;

  let nextHash = current.password_hash;
  if (new_password && new_password.length >= 4) {
    nextHash = await bcrypt.hash(new_password, 10);
  }

  await pool.query(
    `UPDATE users SET name = ?, login_id = ?, role = ?, is_active = ?, permissions = ?, password_hash = ? WHERE id = ?`,
    [nextName, nextLogin, nextRole, nextActive, JSON.stringify(nextPerms), nextHash, id]
  );

  res.json({ ok: true });
});

router.delete('/:id', async (req: AuthRequest, res) => {
  const id = String(req.params.id);
  if (id === req.user!.id) {
    res.status(400).json({ error: 'You cannot delete your own account' });
    return;
  }

  const [rows] = await pool.query<any[]>(`SELECT id, role FROM users WHERE id = ? LIMIT 1`, [id]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  if (rows[0].role === 'super_admin') {
    const [supers] = await pool.query<any[]>(
      `SELECT COUNT(*) AS cnt FROM users WHERE role = 'super_admin' AND id <> ?`,
      [id]
    );
    if (Number(supers[0]?.cnt || 0) === 0) {
      res.status(400).json({ error: 'Cannot delete the last Super Admin account' });
      return;
    }
  }

  // Reassign customers, visits, and documents to the acting Super Admin before deleting
  await pool.query(`UPDATE customers SET owner_user_id = ? WHERE owner_user_id = ?`, [
    req.user!.id,
    id,
  ]);
  await pool.query(`UPDATE visits SET created_by_user_id = ? WHERE created_by_user_id = ?`, [
    req.user!.id,
    id,
  ]);
  await pool.query(
    `UPDATE customer_documents SET uploaded_by_user_id = ? WHERE uploaded_by_user_id = ?`,
    [req.user!.id, id]
  );
  await pool.query(
    `UPDATE ledger_entries SET created_by_user_id = ? WHERE created_by_user_id = ?`,
    [req.user!.id, id]
  );
  await pool.query(
    `UPDATE farm_seasons SET created_by_user_id = ? WHERE created_by_user_id = ?`,
    [req.user!.id, id]
  );
  await pool.query(
    `UPDATE relatives SET created_by_user_id = ? WHERE created_by_user_id = ?`,
    [req.user!.id, id]
  );
  await pool.query(`DELETE FROM users WHERE id = ?`, [id]);

  res.json({ ok: true });
});

export default router;
