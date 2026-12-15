import { Router } from 'express';
import crypto from 'node:crypto';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { pool } from '../db.js';
import { authenticate, AuthRequest, requireSuperAdmin } from '../middleware/auth.js';
import {
  canViewAllCustomers,
  normalizeAadhaar,
  normalizeMobile,
} from '../utils/customerAccess.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

function parseExcelDate(raw: unknown): string | null {
  if (!raw) return null;
  if (typeof raw === 'number') {
    const parsed = XLSX.SSF.parse_date_code(raw);
    if (!parsed) return null;
    return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
  }
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    return `${dmy[3]}-${dmy[2].padStart(2, '0')}-${dmy[1].padStart(2, '0')}`;
  }
  const dt = new Date(str);
  return Number.isNaN(dt.getTime()) ? null : dt.toISOString().slice(0, 10);
}

router.post(
  '/import/bulk',
  authenticate,
  requireSuperAdmin,
  upload.single('file'),
  async (req: AuthRequest, res) => {
    let rows: Record<string, unknown>[] = [];
    if (req.file) {
      const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
      const firstSheet = workbook.SheetNames[0];
      rows = firstSheet ? XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet]) : [];
    } else if (Array.isArray(req.body?.rows)) {
      rows = req.body.rows;
    }

    if (rows.length === 0) {
      res.status(400).json({ error: 'No rows or Excel/CSV file provided' });
      return;
    }

    let createdCustomers = 0;
    let matchedCustomers = 0;
    let createdPortfolios = 0;
    let skippedRows = 0;

    for (const row of rows) {
      const pick = (...keys: string[]) => {
        for (const k of keys) {
          const found = Object.entries(row).find(
            ([rk]) => rk.trim().toLowerCase() === k.toLowerCase()
          );
          if (found && found[1] !== undefined && found[1] !== null && String(found[1]).trim() !== '') {
            return found[1];
          }
        }
        return undefined;
      };

      const rawName = pick('name', 'customer_name', 'client_name');
      const rawMobile = pick('mobile', 'phone', 'mobile_no', 'contact');
      const mobile = normalizeMobile(String(rawMobile || ''));

      if (!rawName || mobile.length !== 10) {
        skippedRows++;
        continue;
      }

      const village = pick('village', 'gam', 'city', 'area');
      const birthDate = parseExcelDate(pick('birth_date', 'dob', 'birthday'));
      const anniversaryDate = parseExcelDate(pick('anniversary_date', 'anniversary'));
      const panRaw = pick('pan', 'pan_number');
      const panNumber = panRaw ? String(panRaw).trim().toUpperCase() : null;
      const aadhaarRaw = pick('aadhaar', 'aadhaar_number', 'aadhar');
      const aadhaarNum = aadhaarRaw ? normalizeAadhaar(String(aadhaarRaw)) : '';
      const aadhaarNumber = aadhaarNum.length === 12 ? aadhaarNum : null;
      const businessRaw = String(pick('business_type', 'business', 'category') || 'LIC');
      const businessType = ['LIC', 'Mutual Fund', 'Vehicle Insurance'].includes(businessRaw)
        ? businessRaw
        : 'LIC';

      // Enforce unique mobile number during bulk import
      const [existing] = await pool.query<any[]>(`SELECT * FROM customers WHERE mobile = ? LIMIT 1`, [
        mobile,
      ]);

      let customerId: string;
      if (existing.length > 0) {
        customerId = existing[0].id;
        matchedCustomers++;
        await pool.query(
          `UPDATE customers
           SET village = COALESCE(village, ?),
               birth_date = COALESCE(birth_date, ?),
               anniversary_date = COALESCE(anniversary_date, ?),
               pan_number = COALESCE(pan_number, ?),
               aadhaar_number = COALESCE(aadhaar_number, ?)
           WHERE id = ?`,
          [
            village ? String(village).trim() : null,
            birthDate,
            anniversaryDate,
            panNumber,
            aadhaarNumber,
            customerId,
          ]
        );
      } else {
        customerId = crypto.randomUUID();
        createdCustomers++;
        await pool.query(
          `INSERT INTO customers
            (id, owner_user_id, name, mobile, village, birth_date, anniversary_date, pan_number, aadhaar_number, business_tags)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            customerId,
            req.user!.id,
            String(rawName).trim(),
            mobile,
            village ? String(village).trim() : null,
            birthDate,
            anniversaryDate,
            panNumber,
            aadhaarNumber,
            JSON.stringify([businessType]),
          ]
        );
      }

      const refNo = pick('policy_no', 'reference_number', 'folio_no', 'policy');
      const dueDate = parseExcelDate(pick('due_date', 'next_due', 'expiry_date')) || new Date().toISOString().slice(0, 10);
      const startDate = parseExcelDate(pick('start_date', 'doc'));
      const paidUptoDate = parseExcelDate(pick('paid_upto_date', 'paid_upto'));
      const holderName = pick('holder_name', 'family_member', 'holder');
      const sumAssured = pick('sum_assured', 'idv');
      const nomineeName = pick('nominee', 'nominee_name');

      if (refNo) {
        const cleanRef = String(refNo).trim();
        const [dupPort] = await pool.query<any[]>(
          `SELECT id FROM portfolios WHERE customer_id = ? AND reference_number = ? LIMIT 1`,
          [customerId, cleanRef]
        );
        if (dupPort.length === 0) {
          createdPortfolios++;
          await pool.query(
            `INSERT INTO portfolios
              (id, customer_id, holder_name, business_type, reference_number, plan_or_fund_name, amount, sum_assured, nominee_name, frequency, start_date, paid_upto_date, due_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              crypto.randomUUID(),
              customerId,
              holderName ? String(holderName).trim() : null,
              businessType,
              cleanRef,
              pick('plan_name', 'plan_or_fund_name', 'scheme') || null,
              Number(pick('amount', 'premium', 'sip_amount') || 0),
              sumAssured ? Number(sumAssured) : null,
              nomineeName ? String(nomineeName).trim() : null,
              String(pick('frequency') || 'yearly'),
              startDate,
              paidUptoDate,
              dueDate,
            ]
          );
        }
      }
    }

    res.json({
      totalRows: rows.length,
      createdCustomers,
      matchedCustomers,
      createdPortfolios,
      skippedRows,
    });
  }
);

router.get('/export/backup', authenticate, requireSuperAdmin, async (req: AuthRequest, res) => {
  const user = req.user!;

  const ownerFilter = canViewAllCustomers(user) ? '' : 'WHERE owner_user_id = ?';
  const ownerParam = canViewAllCustomers(user) ? [] : [user.id];

  const [customers] = await pool.query<any[]>(`SELECT * FROM customers ${ownerFilter}`, ownerParam);
  const customerIds = customers.map((c) => c.id);

  let visits: any[] = [];
  let portfolios: any[] = [];
  let documents: any[] = [];

  if (customerIds.length > 0) {
    const placeholders = customerIds.map(() => '?').join(', ');
    const [vRows] = await pool.query<any[]>(
      `SELECT * FROM visits WHERE customer_id IN (${placeholders}) ORDER BY visited_at DESC`,
      customerIds
    );
    const [pRows] = await pool.query<any[]>(
      `SELECT * FROM portfolios WHERE customer_id IN (${placeholders})`,
      customerIds
    );
    const [dRows] = await pool.query<any[]>(
      `SELECT id, customer_id, document_type, document_title, document_number, file_name, file_size, uploaded_at
       FROM customer_documents WHERE customer_id IN (${placeholders})`,
      customerIds
    );
    visits = vRows;
    portfolios = pRows;
    documents = dRows;
  }

  if (req.query.format === 'xlsx') {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(customers), 'Customers');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(visits), 'CasePaperVisits');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(portfolios), 'Portfolios');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(documents), 'Documents');
    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', 'attachment; filename="harvi-vms-backup.xlsx"');
    res.send(buffer);
    return;
  }

  res.json({ exported_at: new Date().toISOString(), customers, visits, portfolios, documents });
});

export default router;
