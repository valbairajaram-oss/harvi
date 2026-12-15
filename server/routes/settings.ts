import { Router } from 'express';
import { pool } from '../db.js';
import { authenticate, AuthRequest, isAdminOrSuper } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);

router.get('/', async (_req, res) => {
  const [rows] = await pool.query<any[]>(`SELECT * FROM app_settings WHERE id = 'default' LIMIT 1`);
  if (rows.length === 0) {
    res.json({
      settings: {
        id: 'default',
        call_reminder_advance_days: 1,
        birthday_advance_days: 1,
        due_alert_days_lic: 30,
        due_alert_days_sip: 5,
        default_language: 'gu',
        alarm_tone: 'chime',
      },
    });
    return;
  }
  res.json({ settings: rows[0] });
});

router.put('/', async (req: AuthRequest, res) => {
  const canEdit = isAdminOrSuper(req.user) || Boolean(req.user?.permissions?.can_edit_settings);
  if (!canEdit) {
    res.status(403).json({ error: 'Only Main Admin or permitted users can edit settings' });
    return;
  }

  const {
    call_reminder_advance_days,
    birthday_advance_days,
    due_alert_days_lic,
    due_alert_days_sip,
    default_language,
    alarm_tone,
  } = req.body;

  const clampDays = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 && n <= 365 ? Math.floor(n) : fallback;
  };

  await pool.query(
    `UPDATE app_settings
     SET call_reminder_advance_days = ?,
         birthday_advance_days = ?,
         due_alert_days_lic = ?,
         due_alert_days_sip = ?,
         default_language = ?,
         alarm_tone = ?,
         updated_by = ?
     WHERE id = 'default'`,
    [
      clampDays(call_reminder_advance_days, 1),
      clampDays(birthday_advance_days, 1),
      clampDays(due_alert_days_lic, 30),
      clampDays(due_alert_days_sip, 5),
      default_language === 'en' ? 'en' : 'gu',
      typeof alarm_tone === 'string' && alarm_tone.trim() ? alarm_tone.trim() : 'chime',
      req.user!.id,
    ]
  );

  const [updated] = await pool.query<any[]>(`SELECT * FROM app_settings WHERE id = 'default' LIMIT 1`);
  res.json({ settings: updated[0] });
});

export default router;
