import { Router } from 'express';
import crypto from 'node:crypto';
import { pool } from '../db.js';
import { authenticate, AuthRequest } from '../middleware/auth.js';
import { canViewAllCustomers, getAuthorizedCustomer } from '../utils/customerAccess.js';

const router = Router();
router.use(authenticate);

function getIstDateKeys(advanceDays: number): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = 0; i <= advanceDays; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    keys.push(`${mm}-${dd}`);
  }
  return keys;
}

router.get('/dashboard', async (req: AuthRequest, res) => {
  const user = req.user!;
  const [settingsRows] = await pool.query<any[]>(
    `SELECT * FROM app_settings WHERE id = 'default' LIMIT 1`
  );
  const settings = settingsRows[0] || {
    call_reminder_advance_days: 1,
    birthday_advance_days: 1,
    due_alert_days_lic: 30,
    due_alert_days_sip: 5,
  };

  const ownerFilter = canViewAllCustomers(user) ? '' : ' AND c.owner_user_id = ?';
  const ownerParam = canViewAllCustomers(user) ? [] : [user.id];

  // Today's & overdue pending reminders
  const [todayReminders] = await pool.query<any[]>(
    `SELECT v.*, c.name AS customer_name, c.mobile AS customer_mobile, c.village AS customer_village
     FROM visits v
     JOIN customers c ON c.id = v.customer_id
     WHERE v.reminder_at IS NOT NULL
       AND v.followup_status = 'pending'
       AND DATE(v.reminder_at) <= CURDATE()
       ${ownerFilter}
     ORDER BY v.reminder_at ASC`,
    ownerParam
  );

  // Advance reminders (within N days configured in Settings, default 1 day)
  const advDays = Number(settings.call_reminder_advance_days ?? 1);
  let advanceReminders: any[] = [];
  if (advDays > 0) {
    const [rows] = await pool.query<any[]>(
      `SELECT v.*, c.name AS customer_name, c.mobile AS customer_mobile, c.village AS customer_village
       FROM visits v
       JOIN customers c ON c.id = v.customer_id
       WHERE v.reminder_at IS NOT NULL
         AND v.followup_status = 'pending'
         AND DATE(v.reminder_at) > CURDATE()
         AND DATE(v.reminder_at) <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
         ${ownerFilter}
       ORDER BY v.reminder_at ASC`,
      [advDays, ...ownerParam]
    );
    advanceReminders = rows;
  }

  // Due ringing alarms (exact Date & Time reached, not yet confirmed OK)
  const [dueAlarms] = await pool.query<any[]>(
    `SELECT v.*, c.name AS customer_name, c.mobile AS customer_mobile, c.village AS customer_village
     FROM visits v
     JOIN customers c ON c.id = v.customer_id
     WHERE v.reminder_at IS NOT NULL
       AND v.reminder_at <= NOW()
       AND v.alarm_status = 'pending'
       AND v.followup_status = 'pending'
       ${ownerFilter}
     ORDER BY v.reminder_at ASC`,
    ownerParam
  );

  // Birthdays & Marriage Anniversaries (Today + N days advance)
  const celebrationDays = Number(settings.birthday_advance_days ?? 1);
  const mmddKeys = getIstDateKeys(Math.min(celebrationDays, 30));
  const placeholders = mmddKeys.map(() => '?').join(', ');

  const [celebrations] = await pool.query<any[]>(
    `SELECT id, name, mobile, village, birth_date, anniversary_date,
            DATE_FORMAT(birth_date, '%m-%d') AS birth_mmdd,
            DATE_FORMAT(anniversary_date, '%m-%d') AS anniversary_mmdd
     FROM customers c
     WHERE (
       (birth_date IS NOT NULL AND DATE_FORMAT(birth_date, '%m-%d') IN (${placeholders}))
       OR
       (anniversary_date IS NOT NULL AND DATE_FORMAT(anniversary_date, '%m-%d') IN (${placeholders}))
     )
     ${ownerFilter}
     ORDER BY name ASC`,
    [...mmddKeys, ...mmddKeys, ...ownerParam]
  );

  res.json({
    advanceDays: advDays,
    todayReminders,
    advanceReminders,
    dueAlarms,
    celebrations,
  });
});

router.post('/', async (req: AuthRequest, res) => {
  const {
    customer_id,
    business_type,
    interaction_type,
    visited_at,
    discussion_notes,
    reminder_at,
    reminder_type,
    followup_note,
  } = req.body;

  if (!customer_id || !discussion_notes?.trim()) {
    res.status(400).json({ error: 'customer_id and discussion_notes are required' });
    return;
  }

  const access = await getAuthorizedCustomer(String(customer_id), req.user!);
  if (access.status !== 200) {
    res.status(access.status).json({ error: access.status === 404 ? 'Customer not found' : 'Forbidden' });
    return;
  }

  const id = crypto.randomUUID();
  const hasReminder = Boolean(reminder_at);

  await pool.query(
    `INSERT INTO visits
      (id, customer_id, created_by_user_id, business_type, interaction_type, visited_at, discussion_notes,
       reminder_at, reminder_type, followup_note, followup_status, alarm_status)
     VALUES (?, ?, ?, ?, ?, COALESCE(?, NOW()), ?, ?, ?, ?, 'pending', 'pending')`,
    [
      id,
      customer_id,
      req.user!.id,
      business_type || 'General',
      interaction_type || 'Note',
      visited_at || null,
      discussion_notes.trim(),
      hasReminder ? reminder_at : null,
      hasReminder ? reminder_type || 'Call' : null,
      followup_note?.trim() || null,
    ]
  );

  const [created] = await pool.query<any[]>(`SELECT * FROM visits WHERE id = ?`, [id]);
  res.status(201).json({ visit: created[0] });
});

router.patch('/:id', async (req: AuthRequest, res) => {
  const visitId = String(req.params.id);
  const [rows] = await pool.query<any[]>(`SELECT * FROM visits WHERE id = ? LIMIT 1`, [visitId]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Visit note not found' });
    return;
  }

  const visit = rows[0];
  const access = await getAuthorizedCustomer(visit.customer_id, req.user!);
  if (access.status !== 200) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const { action, snooze_minutes, followup_status, reminder_at, discussion_notes } = req.body as {
    action?: 'confirm_alarm' | 'snooze_alarm' | 'complete_followup';
    snooze_minutes?: number;
    followup_status?: 'pending' | 'completed' | 'rescheduled';
    reminder_at?: string | null;
    discussion_notes?: string;
  };

  if (action === 'confirm_alarm') {
    await pool.query(
      `UPDATE visits SET alarm_status = 'confirmed', alarm_confirmed_at = NOW() WHERE id = ?`,
      [visitId]
    );
  } else if (action === 'snooze_alarm') {
    const mins = Number(snooze_minutes || 15);
    await pool.query(
      `UPDATE visits
       SET alarm_status = 'pending',
           reminder_at = DATE_ADD(NOW(), INTERVAL ? MINUTE)
       WHERE id = ?`,
      [Math.max(1, Math.min(mins, 1440)), visitId]
    );
  } else if (action === 'complete_followup') {
    await pool.query(
      `UPDATE visits
       SET followup_status = 'completed',
           alarm_status = 'confirmed',
           alarm_confirmed_at = COALESCE(alarm_confirmed_at, NOW())
       WHERE id = ?`,
      [visitId]
    );
  } else {
    await pool.query(
      `UPDATE visits
       SET followup_status = COALESCE(?, followup_status),
           reminder_at = ?,
           discussion_notes = COALESCE(?, discussion_notes)
       WHERE id = ?`,
      [
        followup_status || null,
        reminder_at !== undefined ? reminder_at : visit.reminder_at,
        discussion_notes ? discussion_notes.trim() : null,
        visitId,
      ]
    );
  }

  const [updated] = await pool.query<any[]>(`SELECT * FROM visits WHERE id = ?`, [visitId]);
  res.json({ visit: updated[0] });
});

export default router;
