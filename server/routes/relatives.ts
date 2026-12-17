import { Router } from 'express';
import crypto from 'node:crypto';
import * as XLSX from 'xlsx';
import { pool } from '../db.js';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth.js';
import { normalizeMobile } from '../utils/customerAccess.js';

const router = Router();
router.use(authenticate, requireAdmin);

function buildRelativesWhere(query: Record<string, unknown>) {
  const conditions: string[] = [];
  const params: unknown[] = [];

  const q = typeof query.q === 'string' ? query.q.trim() : '';
  const village = typeof query.village === 'string' ? query.village.trim() : '';
  const relation = typeof query.relation === 'string' ? query.relation.trim() : '';
  const inviteMode = typeof query.invite_mode === 'string' ? query.invite_mode.trim() : '';
  const invited = typeof query.invited === 'string' ? query.invited.trim() : '';

  if (q) {
    const like = `%${q}%`;
    conditions.push(`(name LIKE ? OR mobile LIKE ? OR village LIKE ? OR address LIKE ? OR relation LIKE ?)`);
    params.push(like, like, like, like, like);
  }
  if (village) {
    conditions.push(`village = ?`);
    params.push(village);
  }
  if (relation) {
    conditions.push(`relation = ?`);
    params.push(relation);
  }
  if (inviteMode) {
    conditions.push(`invite_mode = ?`);
    params.push(inviteMode);
  }
  if (invited === 'yes') {
    conditions.push(`is_invited = TRUE`);
  } else if (invited === 'no') {
    conditions.push(`is_invited = FALSE`);
  }

  return {
    whereSql: conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '',
    params,
  };
}

router.get('/', async (req, res) => {
  const { whereSql, params } = buildRelativesWhere(req.query as Record<string, unknown>);
  const [rows] = await pool.query<any[]>(
    `SELECT * FROM relatives ${whereSql} ORDER BY is_invited ASC, village ASC, name ASC LIMIT 500`,
    params
  );

  const [villageRows] = await pool.query<any[]>(
    `SELECT DISTINCT village FROM relatives WHERE village IS NOT NULL AND TRIM(village) <> '' ORDER BY village ASC`
  );
  const [relationRows] = await pool.query<any[]>(
    `SELECT DISTINCT relation FROM relatives WHERE relation IS NOT NULL AND TRIM(relation) <> '' ORDER BY relation ASC`
  );

  let totalPersons = 0;
  let invitedCount = 0;
  for (const r of rows) {
    totalPersons += Number(r.family_members_count || 1);
    if (r.is_invited) invitedCount++;
  }

  res.json({
    relatives: rows.map((r) => ({
      ...r,
      is_invited: Boolean(r.is_invited),
      family_members_count: Number(r.family_members_count || 1),
    })),
    villages: villageRows.map((v) => v.village),
    relations: relationRows.map((r) => r.relation),
    totals: {
      totalFamilies: rows.length,
      totalPersons,
      invitedCount,
      pendingCount: rows.length - invitedCount,
    },
  });
});

router.get('/export', async (req, res) => {
  const { whereSql, params } = buildRelativesWhere(req.query as Record<string, unknown>);
  const [rows] = await pool.query<any[]>(
    `SELECT name AS Name, relation AS Relation, mobile AS Mobile, village AS Village,
            address AS Address, family_members_count AS Members, invite_mode AS InviteMode,
            group_tag AS GroupTag, IF(is_invited, 'Sent', 'Pending') AS Status, notes AS Notes
     FROM relatives ${whereSql}
     ORDER BY village ASC, name ASC`,
    params
  );

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'KankotriList');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="harvi-kankotri-list.xlsx"');
  res.send(buf);
});

router.post('/', async (req: AuthRequest, res) => {
  const {
    name,
    mobile,
    relation,
    village,
    address,
    family_members_count,
    invite_mode,
    group_tag,
    is_invited,
    notes,
  } = req.body;

  if (!name?.trim()) {
    res.status(400).json({ error: 'Relative name is required' });
    return;
  }

  const id = crypto.randomUUID();
  const cleanMobile = mobile ? normalizeMobile(mobile) : null;

  await pool.query(
    `INSERT INTO relatives
      (id, created_by_user_id, name, mobile, relation, village, address, family_members_count, invite_mode, group_tag, is_invited, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      req.user!.id,
      name.trim(),
      cleanMobile || null,
      relation?.trim() || 'અન્ય',
      village?.trim() || null,
      address?.trim() || null,
      Math.max(1, Number(family_members_count || 1)),
      invite_mode?.trim() || 'કંકોત્રી રૂબરૂ',
      group_tag?.trim() || 'Regular',
      Boolean(is_invited),
      notes?.trim() || null,
    ]
  );

  const [created] = await pool.query<any[]>(`SELECT * FROM relatives WHERE id = ?`, [id]);
  res.status(201).json({
    relative: { ...created[0], is_invited: Boolean(created[0].is_invited) },
  });
});

router.patch('/:id', async (req, res) => {
  const id = String(req.params.id);
  const [rows] = await pool.query<any[]>(`SELECT * FROM relatives WHERE id = ? LIMIT 1`, [id]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Relative not found' });
    return;
  }

  const cur = rows[0];
  const {
    name,
    mobile,
    relation,
    village,
    address,
    family_members_count,
    invite_mode,
    group_tag,
    is_invited,
    notes,
  } = req.body;

  await pool.query(
    `UPDATE relatives
     SET name = ?, mobile = ?, relation = ?, village = ?, address = ?,
         family_members_count = ?, invite_mode = ?, group_tag = ?, is_invited = ?, notes = ?
     WHERE id = ?`,
    [
      name?.trim() || cur.name,
      mobile !== undefined ? (mobile ? normalizeMobile(mobile) : null) : cur.mobile,
      relation?.trim() || cur.relation,
      village !== undefined ? village?.trim() || null : cur.village,
      address !== undefined ? address?.trim() || null : cur.address,
      family_members_count !== undefined
        ? Math.max(1, Number(family_members_count || 1))
        : cur.family_members_count,
      invite_mode?.trim() || cur.invite_mode,
      group_tag?.trim() || cur.group_tag,
      typeof is_invited === 'boolean' ? is_invited : Boolean(cur.is_invited),
      notes !== undefined ? notes?.trim() || null : cur.notes,
      id,
    ]
  );

  const [updated] = await pool.query<any[]>(`SELECT * FROM relatives WHERE id = ?`, [id]);
  res.json({ relative: { ...updated[0], is_invited: Boolean(updated[0].is_invited) } });
});

router.post('/reset-invited', async (_req, res) => {
  await pool.query(`UPDATE relatives SET is_invited = FALSE`);
  res.json({ ok: true });
});

router.delete('/:id', async (req, res) => {
  await pool.query(`DELETE FROM relatives WHERE id = ?`, [String(req.params.id)]);
  res.json({ ok: true });
});

export default router;
