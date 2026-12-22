import { Router } from 'express';
import { pool } from '../db.js';
import { authenticate, AuthRequest, isAdminOrSuper } from '../middleware/auth.js';

const router = Router();

export const DEFAULT_PUBLIC_CONTACT = {
  public_contact_name: 'નકુમ રાજેશકુમાર એમ. (Rajesh bhai LIC)',
  public_whatsapp_phone: '9925630556',
  public_whatsapp_phone_2: '7990965976',
  public_website_label: 'harvi.com',
  office_address:
    'મધુસુદન કોમ્પ્લેક્ષ, શોપ નં. ૨૦૯, બીજો માળ, જકાતનાકા પાસે, રડાર રોડ, ગોકુલનગર, જામનગર.',
  office_map_url:
    'https://www.google.com/maps/search/?api=1&query=Madhusudan+Complex+Jakatnaka+Radar+Road+Gokulnagar+Jamnagar+Gujarat',
  show_web_app_category: true,
};

let contactColumnsEnsured = false;

export async function ensurePublicContactColumns() {
  if (contactColumnsEnsured) return;
  const colsToAdd: [string, string][] = [
    ['public_contact_name', `VARCHAR(160) NOT NULL DEFAULT '${DEFAULT_PUBLIC_CONTACT.public_contact_name}'`],
    ['public_whatsapp_phone', `VARCHAR(20) NOT NULL DEFAULT '${DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone}'`],
    ['public_whatsapp_phone_2', `VARCHAR(20) NOT NULL DEFAULT '${DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone_2}'`],
    ['public_website_label', `VARCHAR(120) NOT NULL DEFAULT '${DEFAULT_PUBLIC_CONTACT.public_website_label}'`],
    ['office_address', `VARCHAR(300) NOT NULL DEFAULT '${DEFAULT_PUBLIC_CONTACT.office_address}'`],
    ['office_map_url', `VARCHAR(500) NOT NULL DEFAULT '${DEFAULT_PUBLIC_CONTACT.office_map_url}'`],
    ['show_web_app_category', `BOOLEAN NOT NULL DEFAULT TRUE`],
  ];

  for (const [colName, colDef] of colsToAdd) {
    try {
      await pool.query(`ALTER TABLE app_settings ADD COLUMN ${colName} ${colDef}`);
    } catch {
      // Column already exists
    }
  }
  contactColumnsEnsured = true;
}

// Public endpoint (no auth required) for PublicWebsite & WhatsApp footer
router.get('/public', async (_req, res) => {
  await ensurePublicContactColumns();
  const [rows] = await pool.query<any[]>(
    `SELECT public_contact_name, public_whatsapp_phone, public_whatsapp_phone_2,
            public_website_label, office_address, office_map_url, show_web_app_category
     FROM app_settings WHERE id = 'default' LIMIT 1`
  );
  const row = rows[0] || {};
  res.json({
    contact: {
      public_contact_name: row.public_contact_name || DEFAULT_PUBLIC_CONTACT.public_contact_name,
      public_whatsapp_phone:
        row.public_whatsapp_phone || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone,
      public_whatsapp_phone_2:
        row.public_whatsapp_phone_2 || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone_2,
      public_website_label: row.public_website_label || DEFAULT_PUBLIC_CONTACT.public_website_label,
      office_address: row.office_address || DEFAULT_PUBLIC_CONTACT.office_address,
      office_map_url: row.office_map_url || DEFAULT_PUBLIC_CONTACT.office_map_url,
      show_web_app_category:
        row.show_web_app_category !== undefined ? Boolean(row.show_web_app_category) : true,
    },
  });
});

router.use(authenticate);

router.get('/', async (_req, res) => {
  await ensurePublicContactColumns();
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
        ...DEFAULT_PUBLIC_CONTACT,
      },
    });
    return;
  }
  res.json({
    settings: {
      ...DEFAULT_PUBLIC_CONTACT,
      ...rows[0],
      show_web_app_category:
        rows[0].show_web_app_category !== undefined ? Boolean(rows[0].show_web_app_category) : true,
    },
  });
});

router.put('/', async (req: AuthRequest, res) => {
  await ensurePublicContactColumns();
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
    public_contact_name,
    public_whatsapp_phone,
    public_whatsapp_phone_2,
    public_website_label,
    office_address,
    office_map_url,
    show_web_app_category,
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

  // Only Super Admin can update Public Contact, Map, Web & App Toggle, & WhatsApp Footer
  if (req.user?.role === 'super_admin') {
    const cleanStr = (v: unknown, fallback: string) =>
      typeof v === 'string' && v.trim() ? v.trim() : fallback;

    await pool.query(
      `UPDATE app_settings
       SET public_contact_name = ?,
           public_whatsapp_phone = ?,
           public_whatsapp_phone_2 = ?,
           public_website_label = ?,
           office_address = ?,
           office_map_url = ?,
           show_web_app_category = ?
       WHERE id = 'default'`,
      [
        cleanStr(public_contact_name, DEFAULT_PUBLIC_CONTACT.public_contact_name),
        cleanStr(public_whatsapp_phone, DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone),
        cleanStr(public_whatsapp_phone_2, DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone_2),
        cleanStr(public_website_label, DEFAULT_PUBLIC_CONTACT.public_website_label),
        cleanStr(office_address, DEFAULT_PUBLIC_CONTACT.office_address),
        cleanStr(office_map_url, DEFAULT_PUBLIC_CONTACT.office_map_url),
        show_web_app_category !== undefined ? Boolean(show_web_app_category) : true,
      ]
    );
  }

  const [updated] = await pool.query<any[]>(`SELECT * FROM app_settings WHERE id = 'default' LIMIT 1`);
  res.json({
    settings: {
      ...DEFAULT_PUBLIC_CONTACT,
      ...updated[0],
      show_web_app_category:
        updated[0]?.show_web_app_category !== undefined
          ? Boolean(updated[0].show_web_app_category)
          : true,
    },
  });
});

export default router;
