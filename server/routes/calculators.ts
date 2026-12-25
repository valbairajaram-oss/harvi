import { Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';
import { pool } from '../db.js';
import { DEFAULT_PUBLIC_CONTACT, ensurePublicContactColumns } from './settings.js';

const router = Router();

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

export interface CalcPdfPayload {
  calculatorTitle: string;
  clientName?: string;
  inputs: { label: string; value: string }[];
  highlights: { label: string; value: string }[];
  table?: {
    headers: string[];
    rows: string[][];
  };
}

router.post('/pdf', async (req, res) => {
  const body = (req.body || {}) as CalcPdfPayload;
  if (!body.calculatorTitle) {
    res.status(400).json({ error: 'calculatorTitle is required' });
    return;
  }

  await ensurePublicContactColumns();
  const [rows] = await pool.query<any[]>(
    `SELECT public_contact_name, public_whatsapp_phone, public_whatsapp_phone_2,
            public_website_label, office_address
     FROM app_settings WHERE id = 'default' LIMIT 1`
  );
  const c = rows[0] || {};
  const contactName = c.public_contact_name || DEFAULT_PUBLIC_CONTACT.public_contact_name;
  const phone1 = c.public_whatsapp_phone || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone;
  const phone2 = c.public_whatsapp_phone_2 || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone_2;
  const websiteLabel = c.public_website_label || DEFAULT_PUBLIC_CONTACT.public_website_label;
  const address = c.office_address || DEFAULT_PUBLIC_CONTACT.office_address;

  const doc = new PDFDocument({
    size: 'A4',
    margin: 36,
    info: {
      Title: body.calculatorTitle,
      Author: 'HARVI Investment & Insurance',
    },
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="harvi-calculation-report.pdf"');
  doc.pipe(res);

  const fontPath = resolveGujaratiFontPath();
  if (fontPath) {
    doc.registerFont('Gujarati', fontPath);
    doc.font('Gujarati');
  } else {
    doc.font('Helvetica');
  }

  const pageWidth = doc.page.width - 72;

  // Header Banner
  doc.rect(36, 32, pageWidth, 74).fill('#0B2341');
  doc
    .fillColor('#E5C76B')
    .fontSize(16)
    .text('HARVI Investment & Insurance (હારવી ઈન્વેસ્ટમેન્ટ એન્ડ ઈન્સ્યોરન્સ)', 50, 44, {
      width: pageWidth - 28,
    });
  doc
    .fillColor('#FFFFFF')
    .fontSize(9.5)
    .text(`${contactName}  |  Mo: ${phone1}, ${phone2}  |  ${websiteLabel}`, 50, 68, {
      width: pageWidth - 28,
    });
  doc
    .fillColor('#CBD5E1')
    .fontSize(8.5)
    .text(address, 50, 84, { width: pageWidth - 28 });

  let y = 122;

  // Calculator Title + Client Name
  doc.fillColor('#0B2341').fontSize(15).text(body.calculatorTitle, 36, y, { width: pageWidth });
  y += 24;

  const todayStr = new Date().toLocaleDateString('en-IN');
  const clientDisplay = body.clientName?.trim() || 'ગ્રાહક (Valued Client)';
  doc
    .fillColor('#334155')
    .fontSize(10.5)
    .text(`ગ્રાહકનું નામ (Client Name): ${clientDisplay}`, 36, y, { width: pageWidth * 0.65 });
  doc
    .fillColor('#64748B')
    .fontSize(9.5)
    .text(`Date: ${todayStr}`, 36 + pageWidth * 0.65, y, {
      width: pageWidth * 0.35,
      align: 'right',
    });
  y += 22;

  // Divider
  doc.moveTo(36, y).lineTo(36 + pageWidth, y).strokeColor('#D4AF37').lineWidth(1).stroke();
  y += 14;

  // Inputs Section
  if (Array.isArray(body.inputs) && body.inputs.length > 0) {
    doc.fillColor('#0B2341').fontSize(11.5).text('આપેલ વિગતો (Input Details)', 36, y);
    y += 18;

    body.inputs.forEach((inp) => {
      doc
        .fillColor('#475569')
        .fontSize(10)
        .text(`• ${inp.label}:`, 44, y, { width: pageWidth * 0.55 });
      doc
        .fillColor('#0B2341')
        .fontSize(10)
        .text(inp.value, 44 + pageWidth * 0.55, y, {
          width: pageWidth * 0.4,
          align: 'right',
        });
      y += 17;
    });
    y += 8;
  }

  // Highlights / Result Summary Box
  if (Array.isArray(body.highlights) && body.highlights.length > 0) {
    const boxHeight = body.highlights.length * 22 + 28;
    doc.roundedRect(36, y, pageWidth, boxHeight, 8).fillAndStroke('#FAF7F0', '#D4AF37');
    let hy = y + 12;
    doc.fillColor('#0B2341').fontSize(11.5).text('ગણતરીનું પરિણામ (Calculation Summary)', 48, hy);
    hy += 20;

    body.highlights.forEach((h) => {
      doc
        .fillColor('#334155')
        .fontSize(10.5)
        .text(h.label, 48, hy, { width: pageWidth * 0.58 });
      doc
        .fillColor('#0B2341')
        .fontSize(11)
        .text(h.value, 48 + pageWidth * 0.58, hy, {
          width: pageWidth * 0.36,
          align: 'right',
        });
      hy += 21;
    });
    y += boxHeight + 16;
  }

  // Optional Table (for Child Education / Addiction Milestones)
  if (body.table && body.table.headers.length > 0 && body.table.rows.length > 0) {
    const cols = body.table.headers.length;
    const colW = pageWidth / cols;

    if (y > doc.page.height - 200) {
      doc.addPage();
      y = 40;
    }

    // Table Header
    doc.rect(36, y, pageWidth, 24).fill('#0B2341');
    body.table.headers.forEach((hdr, i) => {
      doc
        .fillColor('#FFFFFF')
        .fontSize(9)
        .text(hdr, 40 + i * colW, y + 6, { width: colW - 8 });
    });
    y += 24;

    body.table.rows.forEach((row, rIdx) => {
      if (y > doc.page.height - 130) {
        doc.addPage();
        y = 40;
      }
      if (rIdx % 2 === 1) {
        doc.rect(36, y, pageWidth, 22).fill('#FAF7F0');
      }
      row.forEach((cell, i) => {
        doc
          .fillColor('#0B2341')
          .fontSize(8.8)
          .text(cell, 40 + i * colW, y + 5, { width: colW - 8 });
      });
      y += 22;
    });
    y += 14;
  }

  // AMFI Disclaimer Footer (Gujarati)
  const disclaimerY = Math.max(y + 10, doc.page.height - 96);
  if (disclaimerY > doc.page.height - 92 && y > doc.page.height - 110) {
    doc.addPage();
  }
  const boxY = Math.min(disclaimerY, doc.page.height - 86);
  doc.roundedRect(36, boxY, pageWidth, 54, 6).fillAndStroke('#F8FAFC', '#CBD5E1');
  doc
    .fillColor('#0B2341')
    .fontSize(8.5)
    .text(
      'નાકુમ રાજેશકુમાર મોહનભાઈ - AMFI રજિસ્ટર્ડ મ્યુચ્યુઅલ ફંડ ડિસ્ટ્રિબ્યુટર (ARN-131999)',
      46,
      boxY + 10,
      { width: pageWidth - 20 }
    );
  doc
    .fillColor('#475569')
    .fontSize(8)
    .text(
      'મ્યુચ્યુઅલ ફંડ રોકાણ બજારના જોખમોને આધીન છે, કૃપા કરીને સ્કીમ સંબંધિત તમામ દસ્તાવેજો કાળજીપૂર્વક વાંચો.',
      46,
      boxY + 26,
      { width: pageWidth - 20 }
    );

  doc.end();
});

export default router;
