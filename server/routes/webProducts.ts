import { Router } from 'express';
import crypto from 'node:crypto';
import { pool } from '../db.js';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth.js';

const router = Router();

export const WEB_PRODUCT_CATEGORIES = [
  'LIC',
  'Mutual Fund / SIP',
  'Vehicle Insurance',
  'Mediclaim',
  'Web & App Development',
] as const;

export const DEFAULT_PRODUCT_IMAGES: Record<string, string> = {
  LIC: '/products/lic.jpg',
  'Mutual Fund / SIP': '/products/sip.jpg',
  'Vehicle Insurance': '/products/vehicle.jpg',
  Mediclaim: '/products/mediclaim.jpg',
  'Web & App Development': '/products/webapp.jpg',
};

let tableEnsured = false;

export async function ensureWebProductsTableAndSeed() {
  if (tableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS web_products (
      id CHAR(36) PRIMARY KEY,
      category VARCHAR(80) NOT NULL,
      title VARCHAR(180) NOT NULL,
      short_description VARCHAR(500) NOT NULL,
      full_details TEXT NOT NULL,
      benefits JSON NOT NULL,
      image_url VARCHAR(500) NULL,
      badge VARCHAR(80) NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      sort_order INT NOT NULL DEFAULT 0,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_web_products_cat (category, is_active, sort_order)
    )
  `);

  try {
    await pool.query(`ALTER TABLE web_products ADD COLUMN image_url VARCHAR(500) NULL`);
  } catch {
    // Column already exists
  }

  for (const [cat, imgPath] of Object.entries(DEFAULT_PRODUCT_IMAGES)) {
    await pool.query(
      `UPDATE web_products SET image_url = ? WHERE category = ? AND (image_url IS NULL OR image_url = '')`,
      [imgPath, cat]
    );
  }

  const [rows] = await pool.query<any[]>(`SELECT id FROM web_products LIMIT 1`);
  if (rows.length === 0) {
    const defaults = [
      {
        category: 'LIC',
        title: 'LIC જીવન સુરક્ષા અને બચત પ્લાન',
        short_description: 'પરિવારની આર્થિક સુરક્ષા, ટેક્સ બચત અને ગેરંટીડ રિટર્ન માટે શ્રેષ્ઠ જીવન વીમા યોજના.',
        full_details:
          'LIC (ભારતીય જીવન વીમા નિગમ) ની વિવિધ પોલિસીઓ દ્વારા તમારા પરિવારનું ભવિષ્ય સુરક્ષિત કરો. બાળકોના ઉચ્ચ શિક્ષણ, લગ્ન, રિટાયરમેન્ટ અને ટર્મ ઇન્સ્યોરન્સ માટે યોગ્ય પ્લાન પસંદગી અને સંપૂર્ણ પોલિસી સર્વિસ ઉપલબ્ધ છે.',
        benefits: [
          'પરિવાર માટે 100% આર્થિક સુરક્ષા કવચ',
          '80C હેઠળ ટેક્સ બચત અને મેચ્યોરિટી પર કરમુક્ત લાભ',
          'બાળકોના શિક્ષણ અને લગ્ન માટે નિશ્ચિત ફંડ',
          'ક્લેમ અને પ્રીમિયમ રિમાઇન્ડરની સંપૂર્ણ સુવિધા',
        ],
        badge: 'સૌથી લોકપ્રિય',
        sort_order: 1,
      },
      {
        category: 'Mutual Fund / SIP',
        title: 'મ્યુચ્યુઅલ ફંડ અને SIP રોકાણ',
        short_description: 'નાની માસિક બચતથી લાંબા ગાળે મોટું ભંડોળ બનાવવા માટે સ્માર્ટ SIP પ્લાનિંગ.',
        full_details:
          'માત્ર ₹500 થી SIP શરૂ કરીને કમ્પાઉન્ડિંગ (ચક્રવૃદ્ધિ વ્યાજ) નો પૂરો લાભ મેળવો. લક્ષ્ય આધારિત રોકાણ જેમ કે ચાઇલ્ડ એજ્યુકેશન, ઘર ખરીદી અને રિટાયરમેન્ટ માટે યોગ્ય ફંડ પસંદગી અને પોર્ટફોલિયો રિવ્યુ.',
        benefits: [
          'લાંબા ગાળે ફુગાવાને માત આપતું શ્રેષ્ઠ રિટર્ન',
          'માત્ર ₹500/માસથી શરૂઆત કરવાની સુવિધા',
          'જરૂર પડે ત્યારે સરળતાથી ઉપાડ (લિક્વિડિટી)',
          'ELSS ફંડ દ્વારા ટેક્સ બચતનો વિકલ્પ',
        ],
        badge: 'વેલ્થ ક્રિએશન',
        sort_order: 2,
      },
      {
        category: 'Vehicle Insurance',
        title: 'બાઇક, કાર અને કોમર્શિયલ વાહન વીમો',
        short_description: 'તમામ પ્રકારના વાહનો માટે તાત્કાલિક પોલિસી, ઝીરો-ડેપ કવર અને સરળ ક્લેમ સહાય.',
        full_details:
          'ટુ-વ્હીલર, ફોર-વ્હીલર, ટ્રેક્ટર અને કોમર્શિયલ વાહનો માટે થર્ડ-પાર્ટી તેમજ કોમ્પ્રિહેન્સિવ (ફુલ) વીમો. ઓનલાઈન રિન્યુઅલ, NCB ટ્રાન્સફર અને એક્સિડન્ટ ક્લેમમાં સંપૂર્ણ માર્ગદર્શન.',
        benefits: [
          'માત્ર 5 મિનિટમાં તાત્કાલિક પોલિસી કોપી',
          'Zero Depreciation અને Roadside Assistance વિકલ્પ',
          'કેશલેસ ગેરેજ નેટવર્કની સુવિધા',
          'સમયસર રિન્યુઅલ રિમાઇન્ડર અને શ્રેષ્ઠ ક્વોટ',
        ],
        badge: 'તાત્કાલિક પોલિસી',
        sort_order: 3,
      },
      {
        category: 'Mediclaim',
        title: 'ફેમિલી અને પર્સનલ મેડિક્લેમ (Health Insurance)',
        short_description: 'હોસ્પિટલના અણધાર્યા ખર્ચ સામે પરિવારને 100% કેશલેસ સુરક્ષા કવચ.',
        full_details:
          'વધતા જતા મેડિકલ ખર્ચ સામે તમારી બચતને સુરક્ષિત રાખવા માટે શ્રેષ્ઠ હેલ્થ ઇન્સ્યોરન્સ. સમગ્ર પરિવાર માટે ફેમિલી ફ્લોટર, સિનિયર સિટીઝન પ્લાન અને ટોપ-અપ પ્લાનની સુવિધા.',
        benefits: [
          'નેટવર્ક હોસ્પિટલોમાં 100% કેશલેસ સારવાર',
          'પ્રી અને પોસ્ટ હોસ્પિટલાઇઝેશન ખર્ચ કવર',
          'દર વર્ષે નો-ક્લેમ બોનસ (NCB) નો લાભ',
          '80D હેઠળ ઇન્કમ ટેક્સમાં છૂટ',
        ],
        badge: 'કેશલેસ સુવિધા',
        sort_order: 4,
      },
      {
        category: 'Web & App Development',
        title: 'વેબસાઇટ, વેબ એપ અને મોબાઇલ એપ ડેવલપમેન્ટ',
        short_description: 'તમારા બિઝનેસ માટે આધુનિક વેબસાઇટ, કસ્ટમ બિઝનેસ સોફ્ટવેર અને Android APK.',
        full_details:
          'દરેક પ્રકારના બિઝનેસ માટે પ્રોફેશનલ વેબસાઇટ, કસ્ટમ મેનેજમેન્ટ સિસ્ટમ (CRM/VMS/Billing), WhatsApp ઇન્ટિગ્રેશન અને Android મોબાઇલ એપ્લિકેશન બનાવવાની સંપૂર્ણ સેવા.',
        benefits: [
          'મોબાઇલ-ફ્રેન્ડલી અને ફાસ્ટ વેબસાઇટ ડિઝાઇન',
          'કસ્ટમ એડમિન પેનલ અને બિઝનેસ ઓટોમેશન',
          'WhatsApp લીડ જનરેશન અને PDF રિપોર્ટ્સ',
          'Android App (APK) અને લાઇવ હોસ્ટિંગ સપોર્ટ',
        ],
        badge: 'ડિજિટલ સોલ્યુશન',
        sort_order: 5,
      },
    ];

    for (const item of defaults) {
      await pool.query(
        `INSERT INTO web_products (id, category, title, short_description, full_details, benefits, image_url, badge, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?)`,
        [
          crypto.randomUUID(),
          item.category,
          item.title,
          item.short_description,
          item.full_details,
          JSON.stringify(item.benefits),
          DEFAULT_PRODUCT_IMAGES[item.category] || null,
          item.badge,
          item.sort_order,
        ]
      );
    }
  }

  // Ensure the 5 additional card-based products are present if not yet seeded
  const additionalProducts = [
    {
      category: 'LIC',
      title: 'ચાઇલ્ડ એજ્યુકેશન, મેરેજ અને રિટાયરમેન્ટ પ્લાન',
      short_description:
        'બાળકોના ઉચ્ચ શિક્ષણ, લગ્ન પ્રસંગ અને નિવૃત્તિ પછી નિશ્ચિત પેન્શન માટે સુરક્ષિત પ્લાનિંગ.',
      full_details:
        'તમારા બાળકોના ધોરણ 11-12, કોલેજ, માસ્ટર ડિગ્રી અને લગ્નના ખર્ચ માટે અગાઉથી નિશ્ચિત ફંડ તૈયાર કરો. સાથે જ રિટાયરમેન્ટ પછી આજીવન પેન્શન માટે LIC જીવન શાંતિ / ઉમંગ જેવા શ્રેષ્ઠ વિકલ્પો.',
      benefits: [
        'બાળકોના શિક્ષણ અને લગ્ન સમયે ગેરંટીડ રકમ',
        'પ્રીમિયમ વેવર બેનિફિટ (PWB) ની સુરક્ષા',
        'નિવૃત્તિ પછી આજીવન નિશ્ચિત આવક / પેન્શન',
        'લોન અને ટેક્સ બચતનો પૂરો લાભ',
      ],
      badge: 'ફેમિલી પ્લાનિંગ',
      sort_order: 6,
    },
    {
      category: 'Mutual Fund / SIP',
      title: 'SWP, PMS, નેશનલ પેન્શન (NPS) અને ફિક્સ્ડ ઇન્કમ',
      short_description:
        'નિયમિત માસિક આવક (SWP), પોર્ટફોલિયો મેનેજમેન્ટ (PMS), NPS અને સુરક્ષિત ફિક્સ્ડ ઇન્કમ રોકાણ.',
      full_details:
        'એકસાથે રોકાણ કરીને દર મહિને નિશ્ચિત આવક મેળવવા માટે SWP, મોટા રોકાણ માટે PMS, રિટાયરમેન્ટ ટેક્સ બચત માટે નેશનલ પેન્શન સિસ્ટમ (NPS) અને સ્થિર વળતર માટે ફિક્સ્ડ ઇન્કમ ઇન્વેસ્ટમેન્ટ સોલ્યુશન્સ.',
      benefits: [
        'SWP દ્વારા દર મહિને નિયમિત કેશફ્લો',
        'NPS માં 80CCD(1B) હેઠળ વધારાની ₹50,000 ટેક્સ છૂટ',
        'નિષ્ણાતો દ્વારા PMS પોર્ટફોલિયો મેનેજમેન્ટ',
        'ઓછા જોખમ સાથે ફિક્સ્ડ ઇન્કમ વિકલ્પો',
      ],
      badge: 'સ્માર્ટ ઇન્વેસ્ટમેન્ટ',
      sort_order: 7,
    },
    {
      category: 'Mutual Fund / SIP',
      title: 'ટેક્સ પ્લાનિંગ, ગોલ પ્લાનિંગ અને લોન અગેઇન્સ્ટ MF',
      short_description:
        'ELSS દ્વારા ટેક્સ બચત, લક્ષ્ય આધારિત ગોલ પ્લાનિંગ અને મ્યુચ્યુઅલ ફંડ પર સરળ લોન સુવિધા.',
      full_details:
        'તમારા મ્યુચ્યુઅલ ફંડ યુનિટ્સ વેચ્યા વગર તાત્કાલિક જરૂરિયાત માટે Loan Against Mutual Fund મેળવો. સાથે જ આવકવેરા બચત (Tax Planning) અને ઘર-કાર-વ્યવસાય માટે Goal Planning.',
      benefits: [
        'રોકાણ તોડ્યા વગર ઝડપી Loan Against MF',
        'ELSS ફંડમાં સૌથી ઓછો 3 વર્ષનો લોક-ઇન પિરિયડ',
        'દરેક નાણાકીય લક્ષ્ય માટે કસ્ટમ રોડમેપ',
        'સંપૂર્ણ ઓનલાઈન અને પેપરલેસ પ્રક્રિયા',
      ],
      badge: 'ટેક્સ & લોન',
      sort_order: 8,
    },
    {
      category: 'Mediclaim',
      title: 'પર્સનલ એક્સિડેન્ટ અને વર્કર્સ ગ્રુપ ઇન્સ્યોરન્સ',
      short_description:
        'અકસ્માત સામે આર્થિક સુરક્ષા કવચ અને ફેક્ટરી/ઓફિસના કર્મચારીઓ માટે વર્કર્સ ગ્રુપ વીમો.',
      full_details:
        'અણધાર્યા અકસ્માતમાં પરિવાર અને આવકને સુરક્ષિત રાખવા માટે Personal Accident Insurance તેમજ બિઝનેસ, દુકાન અને ઇન્ડસ્ટ્રીના સ્ટાફ માટે Workmen Compensation / Workers Group Insurance.',
      benefits: [
        'અકસ્માતમાં કાયમી કે આંશિક અપંગતા સામે વળતર',
        'ખૂબ ઓછા વાર્ષિક પ્રીમિયમમાં મોટું સુરક્ષા કવચ',
        'વ્યવસાયના કર્મચારીઓ માટે વર્કર્સ ગ્રુપ પોલિસી',
        'ઝડપી અને સરળ ક્લેમ સેટલમેન્ટ સહાય',
      ],
      badge: 'બિઝનેસ & સુરક્ષા',
      sort_order: 9,
    },
    {
      category: 'Vehicle Insurance',
      title: 'જનરલ ઇન્સ્યોરન્સ અને કોમર્શિયલ ફ્લીટ કવર',
      short_description:
        'દુકાન, ગોડાઉન, ફાયર પોલિસી અને ટ્રક-ટેમ્પો-જેસીબી જેવા કોમર્શિયલ વાહનોનો સંપૂર્ણ વીમો.',
      full_details:
        'તમારી દુકાન, ઓફિસ, ફેક્ટરી, માલસામાન માટે Fire & Burglary General Insurance તેમજ ટ્રક, ટ્રેક્ટર, પેસેન્જર અને કોમર્શિયલ વાહનો માટે શ્રેષ્ઠ રિન્યુઅલ ક્વોટ અને ક્લેમ સપોર્ટ.',
      benefits: [
        'દુકાન, સ્ટોક અને મશીનરી માટે ફાયર & જનરલ કવર',
        'કોમર્શિયલ વાહનો માટે સ્પેશિયલ ડિસ્કાઉન્ટ રેટ',
        'એક જ સ્થળે તમામ કંપનીઓના વીમાની સરખામણી',
        'સમયસર રિન્યુઅલ અને WhatsApp પોલિસી કોપી',
      ],
      badge: 'જનરલ & ફ્લીટ',
      sort_order: 10,
    },
  ];

  for (const item of additionalProducts) {
    const [exists] = await pool.query<any[]>(
      `SELECT id FROM web_products WHERE title = ? LIMIT 1`,
      [item.title]
    );
    if (exists.length === 0) {
      await pool.query(
        `INSERT INTO web_products (id, category, title, short_description, full_details, benefits, image_url, badge, is_active, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, TRUE, ?)`,
        [
          crypto.randomUUID(),
          item.category,
          item.title,
          item.short_description,
          item.full_details,
          JSON.stringify(item.benefits),
          DEFAULT_PRODUCT_IMAGES[item.category] || null,
          item.badge,
          item.sort_order,
        ]
      );
    }
  }

  tableEnsured = true;
}

function parseProductRow(row: any) {
  let benefits: string[] = [];
  if (Array.isArray(row.benefits)) {
    benefits = row.benefits;
  } else if (typeof row.benefits === 'string') {
    try {
      const parsed = JSON.parse(row.benefits);
      if (Array.isArray(parsed)) benefits = parsed;
    } catch {
      benefits = [];
    }
  }
  return {
    ...row,
    benefits,
    is_active: Boolean(row.is_active),
  };
}

// Public: list active products (or all if ?all=1 for admin)
router.get('/', async (req, res) => {
  await ensureWebProductsTableAndSeed();
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const includeInactive = req.query.all === '1';

  const conditions: string[] = [];
  const params: unknown[] = [];

  if (!includeInactive) {
    conditions.push('is_active = TRUE');
  }
  if (category && category !== 'All') {
    conditions.push('category = ?');
    params.push(category);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await pool.query<any[]>(
    `SELECT * FROM web_products ${whereSql} ORDER BY sort_order ASC, created_at DESC`,
    params
  );

  res.json({
    categories: WEB_PRODUCT_CATEGORIES,
    products: rows.map(parseProductRow),
  });
});

// Public: get single product detail
router.get('/:id', async (req, res) => {
  await ensureWebProductsTableAndSeed();
  const [rows] = await pool.query<any[]>(`SELECT * FROM web_products WHERE id = ? LIMIT 1`, [
    req.params.id,
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json({ product: parseProductRow(rows[0]) });
});

// Admin: Create product
router.post('/', authenticate, requireAdmin, async (req: AuthRequest, res) => {
  await ensureWebProductsTableAndSeed();
  const {
    category,
    title,
    short_description,
    full_details,
    benefits,
    image_url,
    badge,
    is_active,
    sort_order,
  } = req.body;

  if (!category || !title?.trim() || !short_description?.trim()) {
    res.status(400).json({ error: 'Category, title, and short description are required' });
    return;
  }

  const id = crypto.randomUUID();
  const cleanCat = String(category).trim();
  const resolvedImage =
    typeof image_url === 'string' && image_url.trim()
      ? image_url.trim()
      : DEFAULT_PRODUCT_IMAGES[cleanCat] || null;
  const benefitList = Array.isArray(benefits)
    ? benefits.map((b) => String(b).trim()).filter(Boolean)
    : typeof benefits === 'string'
      ? benefits
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  await pool.query(
    `INSERT INTO web_products (id, category, title, short_description, full_details, benefits, image_url, badge, is_active, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      cleanCat,
      title.trim(),
      short_description.trim(),
      (full_details || short_description).trim(),
      JSON.stringify(benefitList),
      resolvedImage,
      badge ? String(badge).trim() : null,
      is_active !== false,
      Number.isFinite(Number(sort_order)) ? Number(sort_order) : 0,
    ]
  );

  const [rows] = await pool.query<any[]>(`SELECT * FROM web_products WHERE id = ?`, [id]);
  res.status(201).json({ product: parseProductRow(rows[0]) });
});

// Admin: Update product
router.put('/:id', authenticate, requireAdmin, async (req: AuthRequest, res) => {
  await ensureWebProductsTableAndSeed();
  const {
    category,
    title,
    short_description,
    full_details,
    benefits,
    image_url,
    badge,
    is_active,
    sort_order,
  } = req.body;

  const [existing] = await pool.query<any[]>(`SELECT * FROM web_products WHERE id = ? LIMIT 1`, [
    req.params.id,
  ]);
  if (existing.length === 0) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const nextCategory = category ? String(category).trim() : existing[0].category;
  const nextImage =
    image_url !== undefined
      ? typeof image_url === 'string' && image_url.trim()
        ? image_url.trim()
        : DEFAULT_PRODUCT_IMAGES[nextCategory] || null
      : existing[0].image_url;

  const benefitList = Array.isArray(benefits)
    ? benefits.map((b) => String(b).trim()).filter(Boolean)
    : typeof benefits === 'string'
      ? benefits
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
      : parseProductRow(existing[0]).benefits;

  await pool.query(
    `UPDATE web_products
     SET category = ?, title = ?, short_description = ?, full_details = ?, benefits = ?, image_url = ?, badge = ?, is_active = ?, sort_order = ?
     WHERE id = ?`,
    [
      nextCategory,
      title ? title.trim() : existing[0].title,
      short_description ? short_description.trim() : existing[0].short_description,
      full_details !== undefined ? String(full_details).trim() : existing[0].full_details,
      JSON.stringify(benefitList),
      nextImage,
      badge !== undefined ? (badge ? String(badge).trim() : null) : existing[0].badge,
      is_active !== undefined ? Boolean(is_active) : Boolean(existing[0].is_active),
      sort_order !== undefined && Number.isFinite(Number(sort_order))
        ? Number(sort_order)
        : existing[0].sort_order,
      req.params.id,
    ]
  );

  const [rows] = await pool.query<any[]>(`SELECT * FROM web_products WHERE id = ?`, [req.params.id]);
  res.json({ product: parseProductRow(rows[0]) });
});

// Admin: Delete product
router.delete('/:id', authenticate, requireAdmin, async (req: AuthRequest, res) => {
  await ensureWebProductsTableAndSeed();
  const [result] = await pool.query<any>(`DELETE FROM web_products WHERE id = ?`, [req.params.id]);
  if (result.affectedRows === 0) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }
  res.json({ ok: true });
});

export default router;
