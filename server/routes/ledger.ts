import { Router } from 'express';
import crypto from 'node:crypto';
import * as XLSX from 'xlsx';
import { pool } from '../db.js';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth.js';
import { toIsoDate } from '../utils/portfolioSchedule.js';

const router = Router();
router.use(authenticate, requireAdmin);

function buildLedgerWhere(query: Record<string, unknown>) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  const month = typeof query.month === 'string' ? query.month.trim() : '';
  const entryType = typeof query.entry_type === 'string' ? query.entry_type.trim() : '';
  const category = typeof query.category === 'string' ? query.category.trim() : '';
  const q = typeof query.q === 'string' ? query.q.trim() : '';

  if (/^\d{4}-\d{2}$/.test(month)) {
    conditions.push(`DATE_FORMAT(entry_date, '%Y-%m') = ?`);
    params.push(month);
  }
  if (entryType === 'income' || entryType === 'expense') {
    conditions.push(`entry_type = ?`);
    params.push(entryType);
  }
  if (category) {
    conditions.push(`category = ?`);
    params.push(category);
  }
  if (q) {
    const like = `%${q}%`;
    conditions.push(`(title LIKE ? OR category LIKE ? OR notes LIKE ?)`);
    params.push(like, like, like);
  }

  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

router.get('/', async (req, res) => {
  const { whereSql, params } = buildLedgerWhere(req.query as Record<string, unknown>);

  const [rows] = await pool.query<any[]>(
    `SELECT * FROM ledger_entries ${whereSql} ORDER BY entry_date DESC, created_at DESC LIMIT 500`,
    params
  );

  let totalIncome = 0;
  let totalExpense = 0;
  const byCategoryMap: Record<string, { category: string; income: number; expense: number }> = {};

  for (const r of rows) {
    const amt = Number(r.amount || 0);
    if (!byCategoryMap[r.category]) {
      byCategoryMap[r.category] = { category: r.category, income: 0, expense: 0 };
    }
    if (r.entry_type === 'income') {
      totalIncome += amt;
      byCategoryMap[r.category].income += amt;
    } else {
      totalExpense += amt;
      byCategoryMap[r.category].expense += amt;
    }
  }

  const [catRows] = await pool.query<any[]>(
    `SELECT DISTINCT category FROM ledger_entries ORDER BY category ASC`
  );

  res.json({
    entries: rows.map((r) => ({ ...r, entry_date: toIsoDate(r.entry_date) })),
    summary: {
      totalIncome,
      totalExpense,
      netBalance: totalIncome - totalExpense,
      byCategory: Object.values(byCategoryMap),
    },
    categories: catRows.map((c) => c.category),
  });
});

router.get('/export', async (req, res) => {
  const { whereSql, params } = buildLedgerWhere(req.query as Record<string, unknown>);
  const [rows] = await pool.query<any[]>(
    `SELECT entry_date AS Date, entry_type AS Type, category AS Category, title AS Title,
            amount AS Amount, payment_mode AS Mode, notes AS Notes
     FROM ledger_entries ${whereSql}
     ORDER BY entry_date DESC`,
    params
  );

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Ledger');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="harvi-income-expense.xlsx"');
  res.send(buf);
});

router.post('/', async (req: AuthRequest, res) => {
  const { entry_type, category, title, amount, payment_mode, entry_date, notes } = req.body;
  if (!category?.trim() || !title?.trim() || !entry_date) {
    res.status(400).json({ error: 'category, title, and entry_date are required' });
    return;
  }

  const id = crypto.randomUUID();
  await pool.query(
    `INSERT INTO ledger_entries
      (id, created_by_user_id, entry_type, category, title, amount, payment_mode, entry_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      req.user!.id,
      entry_type === 'income' ? 'income' : 'expense',
      category.trim(),
      title.trim(),
      Number(amount || 0),
      ['Cash', 'UPI', 'Bank'].includes(payment_mode) ? payment_mode : 'Cash',
      toIsoDate(entry_date) || toIsoDate(new Date()),
      notes?.trim() || null,
    ]
  );

  const [created] = await pool.query<any[]>(`SELECT * FROM ledger_entries WHERE id = ?`, [id]);
  res.status(201).json({ entry: { ...created[0], entry_date: toIsoDate(created[0].entry_date) } });
});

router.patch('/:id', async (req, res) => {
  const id = String(req.params.id);
  const [rows] = await pool.query<any[]>(`SELECT * FROM ledger_entries WHERE id = ? LIMIT 1`, [id]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Ledger entry not found' });
    return;
  }

  const cur = rows[0];
  const { entry_type, category, title, amount, payment_mode, entry_date, notes } = req.body;

  await pool.query(
    `UPDATE ledger_entries
     SET entry_type = ?, category = ?, title = ?, amount = ?, payment_mode = ?, entry_date = ?, notes = ?
     WHERE id = ?`,
    [
      entry_type === 'income' || entry_type === 'expense' ? entry_type : cur.entry_type,
      category?.trim() || cur.category,
      title?.trim() || cur.title,
      amount !== undefined ? Number(amount) : cur.amount,
      ['Cash', 'UPI', 'Bank'].includes(payment_mode) ? payment_mode : cur.payment_mode,
      entry_date ? toIsoDate(entry_date) : toIsoDate(cur.entry_date),
      notes !== undefined ? notes?.trim() || null : cur.notes,
      id,
    ]
  );

  const [updated] = await pool.query<any[]>(`SELECT * FROM ledger_entries WHERE id = ?`, [id]);
  res.json({ entry: { ...updated[0], entry_date: toIsoDate(updated[0].entry_date) } });
});

router.delete('/:id', async (req, res) => {
  await pool.query(`DELETE FROM ledger_entries WHERE id = ?`, [String(req.params.id)]);
  res.json({ ok: true });
});

export default router;
