import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { pool } from '../db.js';
import { authenticate, AuthRequest, isAdminOrSuper } from '../middleware/auth.js';
import { ensureCustomerAddressColumn } from './customers.js';

const router = Router();
router.use(authenticate);

interface TapalItem {
  name: string;
  mobile: string;
  address: string;
}

function resolveGujaratiFontPath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'server/assets/shruti.ttf'),
    path.resolve(process.cwd(), 'dist-server/assets/shruti.ttf'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

router.get('/pdf', async (req: AuthRequest, res) => {
  const source = req.query.source === 'customers' ? 'customers' : 'relatives';
  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  const village = typeof req.query.village === 'string' ? req.query.village.trim() : '';
  const idsParam = typeof req.query.ids === 'string' ? req.query.ids.trim() : '';
  const selectedIds = idsParam
    ? idsParam
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  let items: TapalItem[] = [];

  if (source === 'relatives') {
    if (!isAdminOrSuper(req.user)) {
      res.status(403).json({ error: 'Admin access required for relatives tapal PDF' });
      return;
    }

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (selectedIds.length > 0) {
      conditions.push(`id IN (${selectedIds.map(() => '?').join(',')})`);
      params.push(...selectedIds);
    }
    if (q) {
      const like = `%${q}%`;
      conditions.push(`(name LIKE ? OR mobile LIKE ? OR village LIKE ? OR address LIKE ?)`);
      params.push(like, like, like, like);
    }
    if (village) {
      conditions.push(`village = ?`);
      params.push(village);
    }

    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query<any[]>(
      `SELECT name, mobile, village, address FROM relatives ${whereSql} ORDER BY village ASC, name ASC`,
      params
    );

    items = rows.map((r) => ({
      name: String(r.name || ''),
      mobile: String(r.mobile || ''),
      address: [r.address, r.village].filter(Boolean).join(', '),
    }));
  } else {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!isAdminOrSuper(req.user)) {
      conditions.push(`owner_user_id = ?`);
      params.push(req.user!.id);
    }
    if (selectedIds.length > 0) {
      conditions.push(`id IN (${selectedIds.map(() => '?').join(',')})`);
      params.push(...selectedIds);
    }
    if (q) {
      const like = `%${q}%`;
      conditions.push(`(name LIKE ? OR mobile LIKE ? OR village LIKE ?)`);
      params.push(like, like, like);
    }
    if (village) {
      conditions.push(`village = ?`);
      params.push(village);
    }

    await ensureCustomerAddressColumn();
    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const [rows] = await pool.query<any[]>(
      `SELECT name, mobile, village, address FROM customers ${whereSql} ORDER BY village ASC, name ASC`,
      params
    );

    items = rows.map((r) => ({
      name: String(r.name || ''),
      mobile: String(r.mobile || ''),
      address: [r.address, r.village].filter(Boolean).join(', '),
    }));
  }

  const doc = new PDFDocument({
    size: 'A4',
    margin: 24,
    info: {
      Title: 'Tapal Address Labels',
      Author: 'RV / HARVI VMS',
    },
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="tapal-${source}.pdf"`);
  doc.pipe(res);

  const fontPath = resolveGujaratiFontPath();
  if (fontPath) {
    doc.registerFont('Gujarati', fontPath);
    doc.font('Gujarati');
  } else {
    doc.font('Helvetica');
  }

  if (items.length === 0) {
    doc.fontSize(14).text('No records found for Tapal Print.', 40, 60);
    doc.end();
    return;
  }

  // A4: 595.28 x 841.89 pt -> 2 columns x 4 rows = 8 cards per page
  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const marginX = 24;
  const marginY = 24;
  const gapX = 12;
  const gapY = 12;
  const cols = 2;
  const rowsPerPage = 4;
  const cardWidth = (pageWidth - marginX * 2 - gapX) / cols;
  const cardHeight = (pageHeight - marginY * 2 - gapY * (rowsPerPage - 1)) / rowsPerPage;

  items.forEach((item, index) => {
    const slot = index % (cols * rowsPerPage);
    if (index > 0 && slot === 0) {
      doc.addPage();
    }

    const col = slot % cols;
    const row = Math.floor(slot / cols);
    const x = marginX + col * (cardWidth + gapX);
    const y = marginY + row * (cardHeight + gapY);

    doc
      .save()
      .lineWidth(0.75)
      .dash(3, { space: 3 })
      .strokeColor('#94A3B8')
      .rect(x, y, cardWidth, cardHeight)
      .stroke()
      .restore();

    const padX = x + 12;
    const textWidth = cardWidth - 24;

    doc
      .fillColor('#64748B')
      .fontSize(9)
      .text('To,', padX, y + 10, { width: textWidth });

    doc
      .fillColor('#0B2341')
      .fontSize(13)
      .text(item.name || '-', padX, y + 26, { width: textWidth, ellipsis: true });

    doc
      .fillColor('#1E293B')
      .fontSize(10.5)
      .text(`Mo: ${item.mobile || '-'}`, padX, y + 52, { width: textWidth });

    doc
      .fillColor('#334155')
      .fontSize(10)
      .text(`Address: ${item.address || '-'}`, padX, y + 72, {
        width: textWidth,
        height: cardHeight - 82,
      });
  });

  doc.end();
});

export default router;
