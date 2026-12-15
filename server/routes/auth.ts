import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db.js';
import { authenticate, AuthRequest, signToken } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req, res) => {
  const { login_id, password } = req.body as { login_id?: string; password?: string };
  if (!login_id || !password) {
    res.status(400).json({ error: 'Login ID and password are required' });
    return;
  }

  try {
    const [rows] = await pool.query<any[]>(
      `SELECT id, name, login_id, password_hash, role, permissions, is_active
       FROM users WHERE login_id = ? LIMIT 1`,
      [login_id.trim()]
    );

    if (rows.length === 0) {
      res.status(401).json({ error: 'Invalid login credentials' });
      return;
    }

    const user = rows[0];
    if (!user.is_active) {
      res.status(403).json({ error: 'Account is disabled by Main Admin' });
      return;
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid login credentials' });
      return;
    }

    const permissions =
      typeof user.permissions === 'string' ? JSON.parse(user.permissions) : user.permissions;
    const token = signToken({ id: user.id, role: user.role });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        login_id: user.login_id,
        role: user.role,
        permissions,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

router.get('/me', authenticate, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

router.post('/change-password', authenticate, async (req: AuthRequest, res) => {
  const { current_password, new_password } = req.body as {
    current_password?: string;
    new_password?: string;
  };
  if (!current_password || !new_password || new_password.length < 4) {
    res.status(400).json({ error: 'Valid current and new password (min 4 chars) required' });
    return;
  }

  const [rows] = await pool.query<any[]>(`SELECT password_hash FROM users WHERE id = ?`, [
    req.user!.id,
  ]);
  const valid = rows[0] && (await bcrypt.compare(current_password, rows[0].password_hash));
  if (!valid) {
    res.status(401).json({ error: 'Current password is incorrect' });
    return;
  }

  const hash = await bcrypt.hash(new_password, 10);
  await pool.query(`UPDATE users SET password_hash = ? WHERE id = ?`, [hash, req.user!.id]);
  res.json({ ok: true });
});

export default router;
