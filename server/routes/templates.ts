import { Router } from 'express';
import crypto from 'node:crypto';
import { pool } from '../db.js';
import { authenticate, AuthRequest, isAdminOrSuper } from '../middleware/auth.js';
import { normalizeMobile } from '../utils/customerAccess.js';
import { DEFAULT_PUBLIC_CONTACT, ensurePublicContactColumns } from './settings.js';

const router = Router();
router.use(authenticate);

router.get('/', async (_req, res) => {
  const [rows] = await pool.query<any[]>(
    `SELECT * FROM message_templates ORDER BY business_type ASC, language ASC`
  );
  res.json({ templates: rows });
});

router.post('/', async (req: AuthRequest, res) => {
  const canEdit = isAdminOrSuper(req.user) || Boolean(req.user?.permissions?.can_edit_settings);
  if (!canEdit) {
    res.status(403).json({ error: 'Permission required to create templates' });
    return;
  }

  const { business_type, language, title, body_template, payment_steps } = req.body;
  if (!business_type || !title?.trim() || !body_template?.trim()) {
    res.status(400).json({ error: 'business_type, title, and body_template are required' });
    return;
  }

  const id = crypto.randomUUID();
  await pool.query(
    `INSERT INTO message_templates (id, business_type, language, title, body_template, payment_steps)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      id,
      business_type,
      language === 'en' ? 'en' : 'gu',
      title.trim(),
      body_template.trim(),
      payment_steps?.trim() || null,
    ]
  );
  const [created] = await pool.query<any[]>(`SELECT * FROM message_templates WHERE id = ?`, [id]);
  res.status(201).json({ template: created[0] });
});

router.put('/:id', async (req: AuthRequest, res) => {
  const canEdit = isAdminOrSuper(req.user) || Boolean(req.user?.permissions?.can_edit_settings);
  if (!canEdit) {
    res.status(403).json({ error: 'Permission required to edit templates' });
    return;
  }

  const id = String(req.params.id);
  const [rows] = await pool.query<any[]>(`SELECT * FROM message_templates WHERE id = ? LIMIT 1`, [
    id,
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Template not found' });
    return;
  }

  const { title, body_template, payment_steps } = req.body;
  await pool.query(
    `UPDATE message_templates
     SET title = COALESCE(?, title),
         body_template = COALESCE(?, body_template),
         payment_steps = ?
     WHERE id = ?`,
    [
      title?.trim() || null,
      body_template?.trim() || null,
      payment_steps !== undefined ? payment_steps : rows[0].payment_steps,
      id,
    ]
  );

  const [updated] = await pool.query<any[]>(`SELECT * FROM message_templates WHERE id = ?`, [id]);
  res.json({ template: updated[0] });
});

router.post('/whatsapp-link', async (req, res) => {
  const {
    mobile,
    name,
    holder_name,
    business_type,
    policy_no,
    amount,
    due_date,
    expiry_date,
    pending_summary,
    language,
  } = req.body;

  const phone = normalizeMobile(mobile);
  if (phone.length !== 10) {
    res.status(400).json({ error: 'Valid 10-digit mobile number required' });
    return;
  }

  const [tplRows] = await pool.query<any[]>(
    `SELECT * FROM message_templates WHERE business_type = ? AND language = ? LIMIT 1`,
    [business_type || 'LIC', language === 'en' ? 'en' : 'gu']
  );

  const tpl = tplRows[0];
  let message = tpl?.body_template || 'નમસ્તે {name},\nવિગત: {policy_no}, રકમ: ₹{amount}, તારીખ: {due_date}';
  const displayName = holder_name ? `${name || ''} (${holder_name})` : name || '';
  const replacements: Record<string, string> = {
    '{name}': displayName,
    '{business_type}': business_type || '',
    '{policy_no}': policy_no || '-',
    '{amount}': amount ? String(amount) : '0',
    '{due_date}': due_date ? String(due_date).slice(0, 10) : '-',
    '{expiry_date}': expiry_date ? String(expiry_date).slice(0, 10) : '-',
    '{payment_steps}': tpl?.payment_steps || '',
  };

  for (const [token, value] of Object.entries(replacements)) {
    message = message.split(token).join(value);
  }

  if (pending_summary) {
    message = `${message}\n\n📌 ${pending_summary}`;
  }

  await ensurePublicContactColumns();
  const [contactRows] = await pool.query<any[]>(
    `SELECT public_contact_name, public_whatsapp_phone, public_website_label
     FROM app_settings WHERE id = 'default' LIMIT 1`
  );
  const c = contactRows[0] || {};
  const websiteLabel = c.public_website_label || DEFAULT_PUBLIC_CONTACT.public_website_label;
  const contactName = c.public_contact_name || DEFAULT_PUBLIC_CONTACT.public_contact_name;
  const contactPhone = c.public_whatsapp_phone || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone;

  message = `${message.trim()}\n\nContact by: ${websiteLabel}\n${contactName} : ${contactPhone}\n\nPowered by:\nhttps://navjivaninfotech.vercel.app/`;

  const whatsappUrl = `https://wa.me/91${phone}?text=${encodeURIComponent(message)}`;
  res.json({ message, whatsappUrl });
});

export default router;
