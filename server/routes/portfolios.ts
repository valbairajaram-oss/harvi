import { Router } from 'express';
import crypto from 'node:crypto';
import { pool } from '../db.js';
import { authenticate, AuthRequest, isAdminOrSuper } from '../middleware/auth.js';
import { canViewAllCustomers, getAuthorizedCustomer } from '../utils/customerAccess.js';
import {
  addCycle,
  computeNextDueAfterPaidUpto,
  enrichPortfolioRow,
  PortfolioFreq,
  toIsoDate,
} from '../utils/portfolioSchedule.js';

const router = Router();
router.use(authenticate);

async function getAlertSettings() {
  const [settingsRows] = await pool.query<any[]>(
    `SELECT due_alert_days_lic, due_alert_days_sip FROM app_settings WHERE id = 'default' LIMIT 1`
  );
  return {
    licDays: Number(settingsRows[0]?.due_alert_days_lic ?? 30),
    sipDays: Number(settingsRows[0]?.due_alert_days_sip ?? 5),
  };
}

router.get('/due', async (req: AuthRequest, res) => {
  const user = req.user!;
  const { licDays, sipDays } = await getAlertSettings();
  const statusFilter = typeof req.query.status === 'string' ? req.query.status.trim() : '';

  const ownerFilter = canViewAllCustomers(user) ? '' : ' AND c.owner_user_id = ?';
  const ownerParam = canViewAllCustomers(user) ? [] : [user.id];

  const [rows] = await pool.query<any[]>(
    `SELECT p.*, c.name AS customer_name, c.mobile AS customer_mobile, c.village AS customer_village
     FROM portfolios p
     JOIN customers c ON c.id = p.customer_id
     WHERE 1=1 ${ownerFilter}
     ORDER BY p.due_date ASC`,
    ownerParam
  );

  const enrichedAll = rows.map((r) => enrichPortfolioRow(r, { licAlertDays: licDays, sipAlertDays: sipDays }));

  // Default "due" list excludes paid/closed/matured unless explicitly requested via ?status=
  const filtered = statusFilter
    ? statusFilter === 'all'
      ? enrichedAll
      : statusFilter === 'overdue_or_lapsed'
        ? enrichedAll.filter((p) => p.computed_status === 'overdue' || p.computed_status === 'lapsed')
        : enrichedAll.filter((p) => p.computed_status === statusFilter)
    : enrichedAll.filter((p) =>
        ['overdue', 'lapsed', 'in_grace', 'due_soon'].includes(p.computed_status)
      );

  res.json({
    dues: filtered,
    allPortfoliosCount: enrichedAll.length,
    licDays,
    sipDays,
  });
});

router.get('/:id/logs', async (req: AuthRequest, res) => {
  const portfolioId = String(req.params.id);
  const [rows] = await pool.query<any[]>(`SELECT customer_id FROM portfolios WHERE id = ? LIMIT 1`, [
    portfolioId,
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Portfolio record not found' });
    return;
  }
  const access = await getAuthorizedCustomer(rows[0].customer_id, req.user!);
  if (access.status !== 200) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }
  const [logs] = await pool.query<any[]>(
    `SELECT * FROM payment_logs WHERE portfolio_id = ? ORDER BY paid_date DESC, created_at DESC`,
    [portfolioId]
  );
  res.json({ logs });
});

router.post('/', async (req: AuthRequest, res) => {
  const {
    customer_id,
    holder_name,
    business_type,
    reference_number,
    plan_or_fund_name,
    amount,
    sum_assured,
    nominee_name,
    frequency,
    start_date,
    paid_upto_date,
    due_date,
    expiry_date,
    is_sip_topup_eligible,
    meta_details,
    status,
  } = req.body;

  if (!customer_id || !business_type || !reference_number?.trim()) {
    res.status(400).json({ error: 'customer_id, business_type, and reference_number are required' });
    return;
  }

  const access = await getAuthorizedCustomer(String(customer_id), req.user!);
  if (access.status !== 200) {
    res.status(access.status).json({ error: access.status === 404 ? 'Customer not found' : 'Forbidden' });
    return;
  }

  const freq: PortfolioFreq = frequency || 'yearly';
  const startIso = toIsoDate(start_date);
  const paidUptoIso = toIsoDate(paid_upto_date);
  let resolvedDue = toIsoDate(due_date);

  if (!resolvedDue && paidUptoIso) {
    resolvedDue = computeNextDueAfterPaidUpto(startIso || paidUptoIso, paidUptoIso, freq);
  }
  if (!resolvedDue) {
    res.status(400).json({ error: 'due_date or paid_upto_date is required' });
    return;
  }

  const id = crypto.randomUUID();
  const { licDays, sipDays } = await getAlertSettings();
  const preview = enrichPortfolioRow(
    {
      business_type,
      frequency: freq,
      start_date: startIso,
      paid_upto_date: paidUptoIso,
      due_date: resolvedDue,
      expiry_date: toIsoDate(expiry_date),
      meta_details: meta_details || null,
      status: status === 'closed' || status === 'matured' ? status : 'paid',
    },
    { licAlertDays: licDays, sipAlertDays: sipDays }
  );

  await pool.query(
    `INSERT INTO portfolios
      (id, customer_id, holder_name, business_type, reference_number, plan_or_fund_name,
       amount, sum_assured, nominee_name, frequency, start_date, paid_upto_date, due_date,
       expiry_date, is_sip_topup_eligible, meta_details, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      customer_id,
      holder_name?.trim() || null,
      business_type,
      reference_number.trim(),
      plan_or_fund_name?.trim() || null,
      Number(amount || 0),
      sum_assured ? Number(sum_assured) : null,
      nominee_name?.trim() || null,
      freq,
      startIso,
      paidUptoIso,
      resolvedDue,
      toIsoDate(expiry_date),
      Boolean(is_sip_topup_eligible),
      meta_details ? JSON.stringify(meta_details) : null,
      preview.computed_status,
    ]
  );

  const [created] = await pool.query<any[]>(`SELECT * FROM portfolios WHERE id = ?`, [id]);
  res.status(201).json({
    portfolio: enrichPortfolioRow(created[0], { licAlertDays: licDays, sipAlertDays: sipDays }),
  });
});

router.patch('/:id', async (req: AuthRequest, res) => {
  const portfolioId = String(req.params.id);
  const [rows] = await pool.query<any[]>(`SELECT * FROM portfolios WHERE id = ? LIMIT 1`, [
    portfolioId,
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Portfolio record not found' });
    return;
  }

  const current = rows[0];
  const access = await getAuthorizedCustomer(current.customer_id, req.user!);
  if (access.status !== 200) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const {
    holder_name,
    business_type,
    reference_number,
    plan_or_fund_name,
    amount,
    sum_assured,
    nominee_name,
    frequency,
    start_date,
    paid_upto_date,
    due_date,
    expiry_date,
    is_sip_topup_eligible,
    meta_details,
    status,
    auto_advance_due,
  } = req.body;

  const nextBusiness = business_type || current.business_type;
  const nextFreq: PortfolioFreq = frequency || current.frequency;
  const nextStart = start_date !== undefined ? toIsoDate(start_date) : toIsoDate(current.start_date);
  const nextPaidUpto =
    paid_upto_date !== undefined ? toIsoDate(paid_upto_date) : toIsoDate(current.paid_upto_date);
  const nextExpiry =
    expiry_date !== undefined ? toIsoDate(expiry_date) : toIsoDate(current.expiry_date);

  let nextDue = due_date !== undefined ? toIsoDate(due_date) : toIsoDate(current.due_date);
  if (auto_advance_due && nextPaidUpto) {
    const anchor = nextStart || toIsoDate(current.due_date) || nextPaidUpto;
    nextDue = computeNextDueAfterPaidUpto(anchor, nextPaidUpto, nextFreq);
  }
  if (!nextDue) nextDue = toIsoDate(current.due_date)!;

  const nextMeta =
    meta_details !== undefined
      ? meta_details
      : typeof current.meta_details === 'string'
        ? JSON.parse(current.meta_details)
        : current.meta_details;

  const { licDays, sipDays } = await getAlertSettings();
  const manualClosedOrMatured = status === 'closed' || status === 'matured';
  const enriched = enrichPortfolioRow(
    {
      business_type: nextBusiness,
      frequency: nextFreq,
      start_date: nextStart,
      paid_upto_date: nextPaidUpto,
      due_date: nextDue,
      expiry_date: nextExpiry,
      meta_details: nextMeta,
      status: manualClosedOrMatured ? status : 'paid',
    },
    { licAlertDays: licDays, sipAlertDays: sipDays }
  );

  const finalStatus = status === 'closed' || status === 'matured' || status === 'lapsed' ? status : enriched.computed_status;

  await pool.query(
    `UPDATE portfolios
     SET holder_name = ?, business_type = ?, reference_number = ?, plan_or_fund_name = ?,
         amount = ?, sum_assured = ?, nominee_name = ?, frequency = ?, start_date = ?,
         paid_upto_date = ?, due_date = ?, expiry_date = ?, is_sip_topup_eligible = ?,
         meta_details = ?, status = ?
     WHERE id = ?`,
    [
      holder_name !== undefined ? holder_name?.trim() || null : current.holder_name,
      nextBusiness,
      reference_number?.trim() || current.reference_number,
      plan_or_fund_name !== undefined ? plan_or_fund_name?.trim() || null : current.plan_or_fund_name,
      amount !== undefined ? Number(amount) : current.amount,
      sum_assured !== undefined ? (sum_assured ? Number(sum_assured) : null) : current.sum_assured,
      nominee_name !== undefined ? nominee_name?.trim() || null : current.nominee_name,
      nextFreq,
      nextStart,
      nextPaidUpto,
      nextDue,
      nextExpiry,
      is_sip_topup_eligible !== undefined
        ? Boolean(is_sip_topup_eligible)
        : Boolean(current.is_sip_topup_eligible),
      nextMeta ? JSON.stringify(nextMeta) : null,
      finalStatus,
      portfolioId,
    ]
  );

  const [updated] = await pool.query<any[]>(`SELECT * FROM portfolios WHERE id = ?`, [portfolioId]);
  res.json({
    portfolio: enrichPortfolioRow(updated[0], { licAlertDays: licDays, sipAlertDays: sipDays }),
  });
});

router.post('/:id/mark-paid', async (req: AuthRequest, res) => {
  const portfolioId = String(req.params.id);
  const [rows] = await pool.query<any[]>(`SELECT * FROM portfolios WHERE id = ? LIMIT 1`, [
    portfolioId,
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Portfolio record not found' });
    return;
  }

  const current = rows[0];
  const access = await getAuthorizedCustomer(current.customer_id, req.user!);
  if (access.status !== 200) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const mode: 'single' | 'upto' = req.body?.mode === 'upto' ? 'upto' : 'single';
  const paidDate = toIsoDate(req.body?.paid_date) || toIsoDate(new Date())!;
  const paidAmount = Number(req.body?.amount ?? current.amount);
  const currentDueIso = toIsoDate(current.due_date) || paidDate;
  const freq: PortfolioFreq = current.frequency || 'yearly';

  let paidUptoIso: string;
  let nextDueDate: string;

  if (mode === 'upto' && req.body?.paid_upto_date) {
    paidUptoIso = toIsoDate(req.body.paid_upto_date) || currentDueIso;
    const anchor = toIsoDate(current.start_date) || currentDueIso;
    nextDueDate = computeNextDueAfterPaidUpto(anchor, paidUptoIso, freq);
  } else {
    paidUptoIso = currentDueIso;
    nextDueDate = addCycle(currentDueIso, freq);
  }

  const remarks =
    req.body?.remarks?.trim() ||
    (mode === 'upto' ? `Paid up to ${paidUptoIso}` : `Installment ${currentDueIso} paid`);

  await pool.query(
    `INSERT INTO payment_logs (id, portfolio_id, paid_date, amount, remarks) VALUES (?, ?, ?, ?, ?)`,
    [crypto.randomUUID(), portfolioId, paidDate, paidAmount, remarks]
  );

  const { licDays, sipDays } = await getAlertSettings();
  const nextEnriched = enrichPortfolioRow(
    {
      ...current,
      paid_upto_date: paidUptoIso,
      due_date: nextDueDate,
      last_paid_date: paidDate,
      status: 'paid',
    },
    { licAlertDays: licDays, sipAlertDays: sipDays }
  );

  await pool.query(
    `UPDATE portfolios SET last_paid_date = ?, paid_upto_date = ?, due_date = ?, status = ? WHERE id = ?`,
    [paidDate, paidUptoIso, nextDueDate, nextEnriched.computed_status, portfolioId]
  );

  const [updated] = await pool.query<any[]>(`SELECT * FROM portfolios WHERE id = ?`, [portfolioId]);
  res.json({
    portfolio: enrichPortfolioRow(updated[0], { licAlertDays: licDays, sipAlertDays: sipDays }),
    nextDueDate,
  });
});

router.delete('/:id', async (req: AuthRequest, res) => {
  if (!isAdminOrSuper(req.user) && !req.user!.permissions?.can_delete) {
    res.status(403).json({ error: 'Delete permission required' });
    return;
  }

  const [rows] = await pool.query<any[]>(`SELECT * FROM portfolios WHERE id = ? LIMIT 1`, [
    String(req.params.id),
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Portfolio record not found' });
    return;
  }

  const access = await getAuthorizedCustomer(rows[0].customer_id, req.user!);
  if (access.status !== 200) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  await pool.query(`DELETE FROM portfolios WHERE id = ?`, [rows[0].id]);
  res.json({ ok: true });
});

export default router;
