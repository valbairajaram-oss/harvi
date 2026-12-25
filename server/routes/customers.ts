import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pool } from '../db.js';
import { authenticate, AuthRequest, isAdminOrSuper, requireAdmin } from '../middleware/auth.js';
import {
  canViewAllCustomers,
  getAuthorizedCustomer,
  normalizeAadhaar,
  normalizeMobile,
  parseJsonField,
} from '../utils/customerAccess.js';
import { enrichPortfolioRow } from '../utils/portfolioSchedule.js';

const router = Router();
router.use(authenticate);

let customerAddressEnsured = false;
export async function ensureCustomerAddressColumn() {
  if (customerAddressEnsured) return;
  try {
    await pool.query(`ALTER TABLE customers ADD COLUMN address TEXT NULL AFTER village`);
  } catch {
    // Column already exists
  }
  customerAddressEnsured = true;
}

function formatCustomer(row: any) {
  return {
    ...row,
    business_tags: parseJsonField<string[]>(row.business_tags, []),
  };
}

router.get('/filter-users', requireAdmin, async (_req: AuthRequest, res) => {
  const [rows] = await pool.query<any[]>(
    `SELECT id, name, login_id, role
     FROM users
     WHERE is_active = TRUE
       AND role <> 'super_admin'
       AND login_id <> '9427771464'
     ORDER BY name ASC`
  );
  res.json({ users: rows });
});

router.get('/villages', async (req: AuthRequest, res) => {
  const user = req.user!;
  const params: unknown[] = [];
  let where = `WHERE village IS NOT NULL AND TRIM(village) <> ''`;
  if (!canViewAllCustomers(user)) {
    where += ` AND owner_user_id = ?`;
    params.push(user.id);
  }

  const [rows] = await pool.query<any[]>(
    `SELECT DISTINCT village FROM customers ${where} ORDER BY village ASC`,
    params
  );
  res.json({ villages: rows.map((r) => r.village) });
});

router.get('/', async (req: AuthRequest, res) => {
  const user = req.user!;
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const village = typeof req.query.village === 'string' ? req.query.village.trim() : '';
  const business = typeof req.query.business === 'string' ? req.query.business.trim() : '';
  const ownerId = typeof req.query.owner_user_id === 'string' ? req.query.owner_user_id.trim() : '';

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!canViewAllCustomers(user)) {
    conditions.push(`c.owner_user_id = ?`);
    params.push(user.id);
  } else if (isAdminOrSuper(user) && ownerId) {
    conditions.push(`c.owner_user_id = ?`);
    params.push(ownerId);
  }

  if (q) {
    const like = `%${q}%`;
    const digitsOnly = q.replace(/\D/g, '');
    const aadhaarLike = digitsOnly ? `%${digitsOnly}%` : like;
    conditions.push(
      `(c.name LIKE ? OR c.mobile LIKE ? OR c.pan_number LIKE ? OR c.aadhaar_number LIKE ? OR c.village LIKE ?)`
    );
    params.push(like, like, like.toUpperCase(), aadhaarLike, like);
  }

  if (village) {
    conditions.push(`c.village = ?`);
    params.push(village);
  }

  if (business) {
    conditions.push(`JSON_CONTAINS(c.business_tags, JSON_QUOTE(?))`);
    params.push(business);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.query<any[]>(
    `SELECT c.*, u.name AS owner_name,
            (SELECT MAX(v.visited_at) FROM visits v WHERE v.customer_id = c.id) AS last_visited_at,
            (SELECT COUNT(*) FROM portfolios p WHERE p.customer_id = c.id) AS total_portfolios,
            (SELECT COUNT(*) FROM portfolios p WHERE p.customer_id = c.id AND p.status NOT IN ('closed','matured') AND p.due_date < CURDATE()) AS overdue_count,
            (SELECT COUNT(*) FROM portfolios p WHERE p.customer_id = c.id AND p.status NOT IN ('closed','matured') AND p.due_date >= CURDATE() AND p.due_date <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)) AS due_soon_count
     FROM customers c
     LEFT JOIN users u ON u.id = c.owner_user_id
     ${whereSql}
     ORDER BY COALESCE(last_visited_at, c.updated_at) DESC
     LIMIT 200`,
    params
  );

  res.json({
    customers: rows.map((r) => ({
      ...formatCustomer(r),
      total_portfolios: Number(r.total_portfolios || 0),
      overdue_count: Number(r.overdue_count || 0),
      due_soon_count: Number(r.due_soon_count || 0),
    })),
  });
});

router.get('/:id', async (req: AuthRequest, res) => {
  const access = await getAuthorizedCustomer(String(req.params.id), req.user!);
  if (access.status !== 200) {
    res.status(access.status).json({ error: access.status === 404 ? 'Customer not found' : 'Forbidden' });
    return;
  }

  const customerId = access.customer.id;
  const [visits] = await pool.query<any[]>(
    `SELECT v.*, u.name AS created_by_name
     FROM visits v
     LEFT JOIN users u ON u.id = v.created_by_user_id
     WHERE v.customer_id = ?
     ORDER BY v.visited_at DESC`,
    [customerId]
  );

  const [settingsRows] = await pool.query<any[]>(
    `SELECT due_alert_days_lic, due_alert_days_sip FROM app_settings WHERE id = 'default' LIMIT 1`
  );
  const licDays = Number(settingsRows[0]?.due_alert_days_lic ?? 30);
  const sipDays = Number(settingsRows[0]?.due_alert_days_sip ?? 5);

  const [portfolios] = await pool.query<any[]>(
    `SELECT * FROM portfolios WHERE customer_id = ? ORDER BY due_date ASC`,
    [customerId]
  );

  const enrichedPortfolios = portfolios.map((p) =>
    enrichPortfolioRow(p, { licAlertDays: licDays, sipAlertDays: sipDays })
  );

  const [documents] = await pool.query<any[]>(
    `SELECT d.*, u.name AS uploaded_by_name
     FROM customer_documents d
     LEFT JOIN users u ON u.id = d.uploaded_by_user_id
     WHERE d.customer_id = ?
     ORDER BY d.uploaded_at DESC`,
    [customerId]
  );

  res.json({
    customer: formatCustomer(access.customer),
    visits,
    portfolios: enrichedPortfolios,
    documents,
  });
});

router.post('/', async (req: AuthRequest, res) => {
  await ensureCustomerAddressColumn();
  const {
    name,
    mobile,
    alternate_mobile,
    village,
    address,
    birth_date,
    anniversary_date,
    pan_number,
    aadhaar_number,
    business_tags,
    notes,
  } = req.body;

  const cleanMobile = normalizeMobile(mobile);
  if (!name?.trim() || cleanMobile.length !== 10) {
    res.status(400).json({ error: 'Customer name and valid 10-digit mobile number are required' });
    return;
  }

  const cleanAadhaar = aadhaar_number ? normalizeAadhaar(aadhaar_number) : '';
  if (cleanAadhaar && cleanAadhaar.length !== 12) {
    res.status(400).json({ error: 'Aadhaar number must be 12 digits' });
    return;
  }

  // Enforce unique mobile number across customers model
  const [existing] = await pool.query<any[]>(`SELECT * FROM customers WHERE mobile = ? LIMIT 1`, [
    cleanMobile,
  ]);
  if (existing.length > 0) {
    res.status(409).json({
      error: 'Customer with this mobile number already exists',
      existingCustomer: formatCustomer(existing[0]),
    });
    return;
  }

  const id = crypto.randomUUID();
  const cleanPan = pan_number ? String(pan_number).trim().toUpperCase() : null;
  const tags = Array.isArray(business_tags) ? business_tags : ['LIC'];

  await pool.query(
    `INSERT INTO customers
      (id, owner_user_id, name, mobile, alternate_mobile, village, address, birth_date, anniversary_date, pan_number, aadhaar_number, business_tags, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      req.user!.id,
      name.trim(),
      cleanMobile,
      alternate_mobile ? normalizeMobile(alternate_mobile) : null,
      village?.trim() || null,
      address?.trim() || null,
      birth_date || null,
      anniversary_date || null,
      cleanPan,
      cleanAadhaar || null,
      JSON.stringify(tags),
      notes?.trim() || null,
    ]
  );

  const [created] = await pool.query<any[]>(`SELECT * FROM customers WHERE id = ?`, [id]);
  res.status(201).json({ customer: formatCustomer(created[0]) });
});

router.patch('/:id', async (req: AuthRequest, res) => {
  await ensureCustomerAddressColumn();
  const access = await getAuthorizedCustomer(String(req.params.id), req.user!);
  if (access.status !== 200) {
    res.status(access.status).json({ error: access.status === 404 ? 'Customer not found' : 'Forbidden' });
    return;
  }

  const current = access.customer;
  const {
    name,
    mobile,
    alternate_mobile,
    village,
    address,
    birth_date,
    anniversary_date,
    pan_number,
    aadhaar_number,
    business_tags,
    notes,
  } = req.body;

  let nextAadhaar = current.aadhaar_number;
  if (aadhaar_number !== undefined) {
    const cleanAadhaar = aadhaar_number ? normalizeAadhaar(aadhaar_number) : '';
    if (cleanAadhaar && cleanAadhaar.length !== 12) {
      res.status(400).json({ error: 'Aadhaar number must be 12 digits' });
      return;
    }
    nextAadhaar = cleanAadhaar || null;
  }

  let nextMobile = current.mobile;
  if (mobile !== undefined) {
    const clean = normalizeMobile(mobile);
    if (clean.length !== 10) {
      res.status(400).json({ error: 'Valid 10-digit mobile number required' });
      return;
    }
    if (clean !== current.mobile) {
      const [dup] = await pool.query<any[]>(
        `SELECT id FROM customers WHERE mobile = ? AND id <> ? LIMIT 1`,
        [clean, current.id]
      );
      if (dup.length > 0) {
        res.status(409).json({ error: 'Another customer already uses this mobile number' });
        return;
      }
      nextMobile = clean;
    }
  }

  await pool.query(
    `UPDATE customers
     SET name = ?, mobile = ?, alternate_mobile = ?, village = ?, address = ?, birth_date = ?, anniversary_date = ?,
         pan_number = ?, aadhaar_number = ?, business_tags = ?, notes = ?
     WHERE id = ?`,
    [
      name !== undefined ? String(name).trim() : current.name,
      nextMobile,
      alternate_mobile !== undefined
        ? alternate_mobile
          ? normalizeMobile(alternate_mobile)
          : null
        : current.alternate_mobile,
      village !== undefined ? (village ? String(village).trim() : null) : current.village,
      address !== undefined ? (address ? String(address).trim() : null) : current.address,
      birth_date !== undefined ? birth_date || null : current.birth_date,
      anniversary_date !== undefined ? anniversary_date || null : current.anniversary_date,
      pan_number !== undefined
        ? pan_number
          ? String(pan_number).trim().toUpperCase()
          : null
        : current.pan_number,
      nextAadhaar,
      business_tags !== undefined
        ? JSON.stringify(Array.isArray(business_tags) ? business_tags : [])
        : JSON.stringify(parseJsonField(current.business_tags, [])),
      notes !== undefined ? (notes ? String(notes).trim() : null) : current.notes,
      current.id,
    ]
  );

  const [updated] = await pool.query<any[]>(`SELECT * FROM customers WHERE id = ?`, [current.id]);
  res.json({ customer: formatCustomer(updated[0]) });
});

router.delete('/:id', async (req: AuthRequest, res) => {
  if (!isAdminOrSuper(req.user) && !req.user!.permissions?.can_delete) {
    res.status(403).json({ error: 'Delete permission required' });
    return;
  }

  const access = await getAuthorizedCustomer(String(req.params.id), req.user!);
  if (access.status !== 200) {
    res.status(access.status).json({ error: access.status === 404 ? 'Customer not found' : 'Forbidden' });
    return;
  }

  const customerId = access.customer.id;
  await pool.query(`DELETE FROM customers WHERE id = ?`, [customerId]);
  const uploadDir = path.resolve(
    process.cwd(),
    process.env.UPLOAD_DIR || 'server/uploads',
    customerId.replace(/[^a-zA-Z0-9_-]/g, '')
  );
  await fs.rm(uploadDir, { recursive: true, force: true }).catch(() => {});
  res.json({ ok: true });
});

export default router;
