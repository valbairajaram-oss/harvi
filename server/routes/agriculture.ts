import { Router } from 'express';
import crypto from 'node:crypto';
import { pool } from '../db.js';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth.js';
import { normalizeMobile } from '../utils/customerAccess.js';
import { toIsoDate } from '../utils/portfolioSchedule.js';

const router = Router();
router.use(authenticate, requireAdmin);

function computeSeasonSummary(season: any, entries: any[]) {
  let totalIncome = 0;
  let totalExpense = 0;
  let bhagiyaPaidExpense = 0;
  let totalUpad = 0;

  for (const e of entries) {
    const amt = Number(e.amount || 0);
    if (e.entry_type === 'income') {
      totalIncome += amt;
    } else if (e.entry_type === 'upad') {
      totalUpad += amt;
    } else {
      totalExpense += amt;
      if (e.paid_by === 'bhagiya') {
        bhagiyaPaidExpense += amt;
      }
    }
  }

  const netProfit = totalIncome - totalExpense;
  const sharePct = Number(season.bhagiya_share_percent || 0);
  const bhagiyaShareAmount = Number(((netProfit * sharePct) / 100).toFixed(2));
  const finalBalancePayableToBhagiya = Number(
    (bhagiyaShareAmount + bhagiyaPaidExpense - totalUpad).toFixed(2)
  );

  return {
    totalIncome,
    totalExpense,
    netProfit,
    bhagiyaShareAmount,
    bhagiyaPaidExpense,
    totalUpad,
    finalBalancePayableToBhagiya,
  };
}

router.get('/seasons', async (_req, res) => {
  const [seasons] = await pool.query<any[]>(
    `SELECT * FROM farm_seasons ORDER BY FIELD(status, 'active', 'settled'), created_at DESC`
  );
  const [entries] = await pool.query<any[]>(`SELECT * FROM farm_entries`);

  const bySeason: Record<string, any[]> = {};
  for (const e of entries) {
    if (!bySeason[e.season_id]) bySeason[e.season_id] = [];
    bySeason[e.season_id].push(e);
  }

  res.json({
    seasons: seasons.map((s) => ({
      ...s,
      bhagiya_share_percent: Number(s.bhagiya_share_percent || 0),
      summary: computeSeasonSummary(s, bySeason[s.id] || []),
    })),
  });
});

router.post('/seasons', async (req: AuthRequest, res) => {
  const {
    season_name,
    farm_name,
    crop_name,
    bhagiya_name,
    bhagiya_mobile,
    bhagiya_share_percent,
    notes,
  } = req.body;

  if (!season_name?.trim() || !farm_name?.trim() || !bhagiya_name?.trim()) {
    res.status(400).json({ error: 'season_name, farm_name, and bhagiya_name are required' });
    return;
  }

  const id = crypto.randomUUID();
  const cleanMobile = bhagiya_mobile ? normalizeMobile(bhagiya_mobile) : null;

  await pool.query(
    `INSERT INTO farm_seasons
      (id, created_by_user_id, season_name, farm_name, crop_name, bhagiya_name, bhagiya_mobile, bhagiya_share_percent, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?)`,
    [
      id,
      req.user!.id,
      season_name.trim(),
      farm_name.trim(),
      crop_name?.trim() || null,
      bhagiya_name.trim(),
      cleanMobile || null,
      Number(bhagiya_share_percent ?? 25),
      notes?.trim() || null,
    ]
  );

  const [created] = await pool.query<any[]>(`SELECT * FROM farm_seasons WHERE id = ?`, [id]);
  res.status(201).json({ season: created[0] });
});

router.patch('/seasons/:id', async (req, res) => {
  const id = String(req.params.id);
  const [rows] = await pool.query<any[]>(`SELECT * FROM farm_seasons WHERE id = ? LIMIT 1`, [id]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Season not found' });
    return;
  }
  const cur = rows[0];
  const {
    season_name,
    farm_name,
    crop_name,
    bhagiya_name,
    bhagiya_mobile,
    bhagiya_share_percent,
    status,
    notes,
  } = req.body;

  await pool.query(
    `UPDATE farm_seasons
     SET season_name = ?, farm_name = ?, crop_name = ?, bhagiya_name = ?, bhagiya_mobile = ?,
         bhagiya_share_percent = ?, status = ?, notes = ?
     WHERE id = ?`,
    [
      season_name?.trim() || cur.season_name,
      farm_name?.trim() || cur.farm_name,
      crop_name !== undefined ? crop_name?.trim() || null : cur.crop_name,
      bhagiya_name?.trim() || cur.bhagiya_name,
      bhagiya_mobile !== undefined
        ? bhagiya_mobile
          ? normalizeMobile(bhagiya_mobile)
          : null
        : cur.bhagiya_mobile,
      bhagiya_share_percent !== undefined ? Number(bhagiya_share_percent) : cur.bhagiya_share_percent,
      status === 'settled' || status === 'active' ? status : cur.status,
      notes !== undefined ? notes?.trim() || null : cur.notes,
      id,
    ]
  );

  const [updated] = await pool.query<any[]>(`SELECT * FROM farm_seasons WHERE id = ?`, [id]);
  res.json({ season: updated[0] });
});

router.delete('/seasons/:id', async (req, res) => {
  await pool.query(`DELETE FROM farm_seasons WHERE id = ?`, [String(req.params.id)]);
  res.json({ ok: true });
});

router.get('/seasons/:seasonId/entries', async (req, res) => {
  const seasonId = String(req.params.seasonId);
  const [sRows] = await pool.query<any[]>(`SELECT * FROM farm_seasons WHERE id = ? LIMIT 1`, [
    seasonId,
  ]);
  if (sRows.length === 0) {
    res.status(404).json({ error: 'Season not found' });
    return;
  }

  const [entries] = await pool.query<any[]>(
    `SELECT * FROM farm_entries WHERE season_id = ? ORDER BY entry_date DESC, created_at DESC`,
    [seasonId]
  );

  res.json({
    season: {
      ...sRows[0],
      bhagiya_share_percent: Number(sRows[0].bhagiya_share_percent || 0),
    },
    entries: entries.map((e) => ({ ...e, entry_date: toIsoDate(e.entry_date) })),
    summary: computeSeasonSummary(sRows[0], entries),
  });
});

router.post('/entries', async (req, res) => {
  const { season_id, entry_type, category, paid_by, quantity_note, amount, entry_date, notes } =
    req.body;

  if (!season_id || !category?.trim() || !entry_date) {
    res.status(400).json({ error: 'season_id, category, and entry_date are required' });
    return;
  }

  const id = crypto.randomUUID();
  await pool.query(
    `INSERT INTO farm_entries
      (id, season_id, entry_type, category, paid_by, quantity_note, amount, entry_date, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      season_id,
      ['expense', 'income', 'upad'].includes(entry_type) ? entry_type : 'expense',
      category.trim(),
      ['owner', 'bhagiya', 'shared'].includes(paid_by) ? paid_by : 'owner',
      quantity_note?.trim() || null,
      Number(amount || 0),
      toIsoDate(entry_date) || toIsoDate(new Date()),
      notes?.trim() || null,
    ]
  );

  const [created] = await pool.query<any[]>(`SELECT * FROM farm_entries WHERE id = ?`, [id]);
  res.status(201).json({ entry: { ...created[0], entry_date: toIsoDate(created[0].entry_date) } });
});

router.patch('/entries/:id', async (req, res) => {
  const id = String(req.params.id);
  const [rows] = await pool.query<any[]>(`SELECT * FROM farm_entries WHERE id = ? LIMIT 1`, [id]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Entry not found' });
    return;
  }
  const cur = rows[0];
  const { entry_type, category, paid_by, quantity_note, amount, entry_date, notes } = req.body;

  await pool.query(
    `UPDATE farm_entries
     SET entry_type = ?, category = ?, paid_by = ?, quantity_note = ?, amount = ?, entry_date = ?, notes = ?
     WHERE id = ?`,
    [
      ['expense', 'income', 'upad'].includes(entry_type) ? entry_type : cur.entry_type,
      category?.trim() || cur.category,
      ['owner', 'bhagiya', 'shared'].includes(paid_by) ? paid_by : cur.paid_by,
      quantity_note !== undefined ? quantity_note?.trim() || null : cur.quantity_note,
      amount !== undefined ? Number(amount) : cur.amount,
      entry_date ? toIsoDate(entry_date) : toIsoDate(cur.entry_date),
      notes !== undefined ? notes?.trim() || null : cur.notes,
      id,
    ]
  );

  const [updated] = await pool.query<any[]>(`SELECT * FROM farm_entries WHERE id = ?`, [id]);
  res.json({ entry: { ...updated[0], entry_date: toIsoDate(updated[0].entry_date) } });
});

router.delete('/entries/:id', async (req, res) => {
  await pool.query(`DELETE FROM farm_entries WHERE id = ?`, [String(req.params.id)]);
  res.json({ ok: true });
});

export default router;
