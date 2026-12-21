import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { createRootConnection, pool, TIDB_DATABASE } from './db.js';
import { ensureWebProductsTableAndSeed } from './routes/webProducts.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function ensurePortfolioUpgrades() {
  const [cols] = await pool.query<any[]>(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'portfolios'`,
    [TIDB_DATABASE]
  );
  const existing = new Set(cols.map((c) => c.COLUMN_NAME));

  const addStatements: [string, string][] = [
    ['holder_name', `ALTER TABLE portfolios ADD COLUMN holder_name VARCHAR(160) NULL AFTER customer_id`],
    ['sum_assured', `ALTER TABLE portfolios ADD COLUMN sum_assured DECIMAL(14, 2) NULL AFTER amount`],
    ['nominee_name', `ALTER TABLE portfolios ADD COLUMN nominee_name VARCHAR(160) NULL AFTER sum_assured`],
    ['start_date', `ALTER TABLE portfolios ADD COLUMN start_date DATE NULL AFTER frequency`],
    ['paid_upto_date', `ALTER TABLE portfolios ADD COLUMN paid_upto_date DATE NULL AFTER start_date`],
    ['meta_details', `ALTER TABLE portfolios ADD COLUMN meta_details JSON NULL AFTER is_sip_topup_eligible`],
  ];

  for (const [colName, sql] of addStatements) {
    if (!existing.has(colName)) {
      await pool.query(sql);
      console.log(`Added column portfolios.${colName}`);
    }
  }

  await pool.query(
    `ALTER TABLE portfolios
     MODIFY COLUMN frequency ENUM('monthly', 'quarterly', 'half_yearly', 'yearly', 'one_time') NOT NULL DEFAULT 'yearly'`
  );
  await pool.query(
    `ALTER TABLE portfolios
     MODIFY COLUMN status ENUM('paid', 'due_soon', 'in_grace', 'overdue', 'lapsed', 'matured', 'closed', 'active') NOT NULL DEFAULT 'paid'`
  );
}

async function ensureUserAndCustomerUpgrades() {
  await pool.query(
    `ALTER TABLE users
     MODIFY COLUMN role ENUM('super_admin', 'admin', 'user') NOT NULL DEFAULT 'user'`
  );

  // Promote 9427771464 to super_admin with full rights
  await pool.query(
    `UPDATE users
     SET role = 'super_admin',
         is_active = TRUE,
         permissions = ?
     WHERE login_id = '9427771464'`,
    [
      JSON.stringify({
        can_view_all_customers: true,
        can_export: true,
        can_delete: true,
        can_edit_settings: true,
      }),
    ]
  );

  const [custCols] = await pool.query<any[]>(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'customers'`,
    [TIDB_DATABASE]
  );
  const existingCustCols = new Set(custCols.map((c) => c.COLUMN_NAME));
  if (!existingCustCols.has('aadhaar_number')) {
    await pool.query(
      `ALTER TABLE customers ADD COLUMN aadhaar_number VARCHAR(16) NULL AFTER pan_number`
    );
    await pool.query(`ALTER TABLE customers ADD INDEX idx_customers_aadhaar (aadhaar_number)`);
    console.log('Added column customers.aadhaar_number');
  }
}

export async function initDatabase() {
  const rootConn = await createRootConnection();
  try {
    await rootConn.query(
      `CREATE DATABASE IF NOT EXISTS \`${TIDB_DATABASE.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    console.log(`Database "${TIDB_DATABASE}" verified/created.`);
  } finally {
    await rootConn.end();
  }

  const schemaSql = await fs.readFile(path.join(__dirname, 'schema.sql'), 'utf8');
  const statements = schemaSql
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  for (const stmt of statements) {
    await pool.query(stmt);
  }
  console.log(`Schema tables verified (${statements.length} statements).`);

  await ensurePortfolioUpgrades();
  await ensureUserAndCustomerUpgrades();

  // Seed initial Main Admin if no admin/super_admin exists
  const [adminRows] = await pool.query<any[]>(
    `SELECT id FROM users WHERE role IN ('super_admin', 'admin') LIMIT 1`
  );
  if (adminRows.length === 0) {
    const adminName = process.env.SEED_ADMIN_NAME || 'Rajeshbhai';
    const adminLogin = process.env.SEED_ADMIN_LOGIN || 'admin@harvi.in';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Harvi@1234';
    const hash = await bcrypt.hash(adminPassword, 10);

    await pool.query(
      `INSERT INTO users (id, name, login_id, password_hash, role, permissions, is_active)
       VALUES (?, ?, ?, ?, 'admin', ?, TRUE)`,
      [
        crypto.randomUUID(),
        adminName,
        adminLogin,
        hash,
        JSON.stringify({
          can_view_all_customers: true,
          can_export: true,
          can_delete: true,
          can_edit_settings: true,
        }),
      ]
    );
    console.log(`Seeded Main Admin user: ${adminLogin}`);
  }

  // Seed default app_settings
  await pool.query(
    `INSERT IGNORE INTO app_settings
      (id, call_reminder_advance_days, birthday_advance_days, due_alert_days_lic, due_alert_days_sip, default_language, alarm_tone)
     VALUES ('default', 1, 1, 30, 5, 'gu', 'chime')`
  );

  // Seed default Gujarati WhatsApp templates if empty
  const [tplRows] = await pool.query<any[]>(`SELECT id FROM message_templates LIMIT 1`);
  if (tplRows.length === 0) {
    const templates = [
      {
        business_type: 'LIC',
        language: 'gu',
        title: 'LIC પ્રીમિયમ રિમાઇન્ડર',
        body_template:
          'નમસ્તે {name},\nતમારી LIC પોલિસીની વિગત નીચે મુજબ છે:\n\n• પોલિસી નંબર: {policy_no}\n• પ્રીમિયમ રકમ: ₹{amount}\n• છેલ્લી તારીખ: {due_date}\n\nપેમેન્ટ ભરવા માટેના સ્ટેપ્સ:\n{payment_steps}\n\nવધુ માહિતી માટે મને કોલ કરજો.\n- HARVI Investment & Insurance',
        payment_steps:
          '1. Google Pay / PhonePe / Paytm ખોલો\n2. LIC Premium વિભાગ પસંદ કરો\n3. પોલિસી નંબર અને જન્મ તારીખ નાખો\n4. રકમ ચકાસી પેમેન્ટ પૂર્ણ કરો અને રસીદ મોકલો',
      },
      {
        business_type: 'Mutual Fund',
        language: 'gu',
        title: 'Mutual Fund SIP રિમાઇન્ડર',
        body_template:
          'નમસ્તે {name},\nતમારા Mutual Fund SIP ની યાદી:\n\n• ફોલિયો નંબર: {policy_no}\n• SIP રકમ: ₹{amount}\n• તારીખ: {due_date}\n\nપેમેન્ટ / ટોપ-અપ માટેના સ્ટેપ્સ:\n{payment_steps}\n\n- HARVI Investment & Insurance',
        payment_steps:
          '1. બેંક ખાતામાં પૂરતું બેલેન્સ રાખો\n2. SIP ટોપ-અપ અથવા ફેરફાર માટે મને કોલ કરો',
      },
      {
        business_type: 'Vehicle Insurance',
        language: 'gu',
        title: 'વાહન વીમો રિન્યુઅલ રિમાઇન્ડર',
        body_template:
          'નમસ્તે {name},\nતમારા વાહન વીમાની રિન્યુઅલ તારીખ નજીક છે:\n\n• ગાડી નંબર: {policy_no}\n• અંદાજિત રકમ: ₹{amount}\n• એક્સપાયરી તારીખ: {due_date}\n\n{payment_steps}\n\nસમયસર રિન્યુઅલ માટે કોલ કરજો.\n- HARVI Investment & Insurance',
        payment_steps:
          '1. જૂની પોલિસી અને RC બુકનો ફોટો મોકલો\n2. રિન્યુઅલ લિંક પરથી ઓનલાઈન પેમેન્ટ કરો',
      },
      {
        business_type: 'Birthday',
        language: 'gu',
        title: 'જન્મ દિવસ શુભેચ્છા',
        body_template:
          'નમસ્તે {name},\n🎂 જન્મદિવસની ખૂબ ખૂબ શુભેચ્છાઓ! તમારું આવનારું વર્ષ સુખ, શાંતિ અને સમૃદ્ધિથી ભરેલું રહે તેવી પ્રાર્થના.\n\n- HARVI Investment & Insurance',
        payment_steps: null,
      },
      {
        business_type: 'Anniversary',
        language: 'gu',
        title: 'મેરેજ એનિવર્સરી શુભેચ્છા',
        body_template:
          'નમસ્તે {name},\n💐 લગ્નજીવનની વર્ષગાંઠની ખૂબ ખૂબ શુભેચ્છાઓ! સદા ખુશ રહો તેવી શુભકામના.\n\n- HARVI Investment & Insurance',
        payment_steps: null,
      },
    ];

    for (const tpl of templates) {
      await pool.query(
        `INSERT INTO message_templates (id, business_type, language, title, body_template, payment_steps)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), tpl.business_type, tpl.language, tpl.title, tpl.body_template, tpl.payment_steps]
      );
    }
    console.log('Seeded default Gujarati WhatsApp templates.');
  }

  await ensureWebProductsTableAndSeed();

  console.log('Database initialization complete!');
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  initDatabase()
    .then(() => pool.end())
    .catch((err) => {
      console.error('Database initialization failed:', err);
      process.exit(1);
    });
}
