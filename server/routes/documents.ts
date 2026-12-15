import { Router } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import multer from 'multer';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { authenticate, AuthRequest, AuthUser, isAdminOrSuper } from '../middleware/auth.js';
import { getAuthorizedCustomer, normalizeAadhaar } from '../utils/customerAccess.js';

const router = Router();
const UPLOAD_ROOT = process.env.VERCEL
  ? '/tmp/harvi-uploads'
  : path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'server/uploads');
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

const storage = multer.diskStorage({
  destination: async (req, _file, cb) => {
    try {
      const safeCustomerId = String(req.params.customerId || 'misc').replace(/[^a-zA-Z0-9_-]/g, '');
      const dir = path.join(UPLOAD_ROOT, safeCustomerId);
      await fs.mkdir(dir, { recursive: true });
      cb(null, dir);
    } catch (err) {
      cb(err as Error, UPLOAD_ROOT);
    }
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').slice(0, 12);
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024, files: 10 },
});

async function resolveUserFromHeaderOrQuery(req: AuthRequest): Promise<AuthUser | null> {
  if (req.user) return req.user;
  const header = req.headers.authorization;
  const token = header?.startsWith('Bearer ')
    ? header.slice(7)
    : typeof req.query.token === 'string'
      ? req.query.token
      : '';
  if (!token) return null;

  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string };
    const [rows] = await pool.query<any[]>(
      `SELECT id, name, login_id, role, permissions, is_active FROM users WHERE id = ? LIMIT 1`,
      [payload.sub]
    );
    if (rows.length === 0 || !rows[0].is_active) return null;
    const row = rows[0];
    return {
      id: row.id,
      name: row.name,
      login_id: row.login_id,
      role: row.role,
      permissions: typeof row.permissions === 'string' ? JSON.parse(row.permissions) : row.permissions,
    };
  } catch {
    return null;
  }
}

router.post(
  '/:customerId',
  authenticate,
  upload.array('files', 10),
  async (req: AuthRequest, res) => {
    const customerId = String(req.params.customerId);
    const access = await getAuthorizedCustomer(customerId, req.user!);
    if (access.status !== 200) {
      res.status(access.status).json({ error: access.status === 404 ? 'Customer not found' : 'Forbidden' });
      return;
    }

    const files = (req.files as Express.Multer.File[]) || [];
    if (files.length === 0) {
      res.status(400).json({ error: 'At least one document file is required' });
      return;
    }

    const docType = req.body.document_type || 'Other';
    const docNumber = req.body.document_number ? String(req.body.document_number).trim().toUpperCase() : null;
    const docNotes = req.body.notes ? String(req.body.notes).trim() : null;

    const inserted: any[] = [];
    for (const file of files) {
      const id = crypto.randomUUID();
      const title =
        req.body.document_title?.trim() || file.originalname.replace(/\.[^.]+$/, '') || docType;
      const relativePath = path.relative(UPLOAD_ROOT, file.path).replace(/\\/g, '/');

      await pool.query(
        `INSERT INTO customer_documents
          (id, customer_id, uploaded_by_user_id, document_type, document_title, document_number,
           file_name, file_type, file_size, storage_path, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          customerId,
          req.user!.id,
          docType,
          title,
          docNumber,
          file.originalname,
          file.mimetype || 'application/octet-stream',
          file.size,
          relativePath,
          docNotes,
        ]
      );
      inserted.push({ id, document_type: docType, document_title: title, file_name: file.originalname });
    }

    // Sync PAN or Aadhaar number to customer profile if blank
    if (docType === 'PAN Card' && docNumber && !access.customer.pan_number) {
      await pool.query(`UPDATE customers SET pan_number = ? WHERE id = ?`, [docNumber, customerId]);
    } else if (docType === 'Aadhaar Card' && docNumber && !access.customer.aadhaar_number) {
      const cleanAadhaar = normalizeAadhaar(docNumber);
      if (cleanAadhaar.length === 12) {
        await pool.query(`UPDATE customers SET aadhaar_number = ? WHERE id = ?`, [
          cleanAadhaar,
          customerId,
        ]);
      }
    }

    res.status(201).json({ documents: inserted });
  }
);

router.get('/file/:docId', async (req: AuthRequest, res) => {
  const user = await resolveUserFromHeaderOrQuery(req);
  if (!user) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const [rows] = await pool.query<any[]>(`SELECT * FROM customer_documents WHERE id = ? LIMIT 1`, [
    String(req.params.docId),
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Document not found' });
    return;
  }

  const doc = rows[0];
  const access = await getAuthorizedCustomer(doc.customer_id, user);
  if (access.status !== 200) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const resolvedPath = path.resolve(UPLOAD_ROOT, doc.storage_path);
  if (!resolvedPath.startsWith(UPLOAD_ROOT)) {
    res.status(400).json({ error: 'Invalid file path' });
    return;
  }

  res.type(doc.file_type || 'application/octet-stream');
  if (req.query.download === '1') {
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.file_name)}"`);
  }
  res.sendFile(resolvedPath);
});

router.delete('/:docId', authenticate, async (req: AuthRequest, res) => {
  if (!isAdminOrSuper(req.user) && !req.user!.permissions?.can_delete) {
    res.status(403).json({ error: 'Delete permission required' });
    return;
  }

  const [rows] = await pool.query<any[]>(`SELECT * FROM customer_documents WHERE id = ? LIMIT 1`, [
    String(req.params.docId),
  ]);
  if (rows.length === 0) {
    res.status(404).json({ error: 'Document not found' });
    return;
  }

  const doc = rows[0];
  const access = await getAuthorizedCustomer(doc.customer_id, req.user!);
  if (access.status !== 200) {
    res.status(403).json({ error: 'Forbidden' });
    return;
  }

  const resolvedPath = path.resolve(UPLOAD_ROOT, doc.storage_path);
  if (resolvedPath.startsWith(UPLOAD_ROOT)) {
    await fs.unlink(resolvedPath).catch(() => {});
  }

  await pool.query(`DELETE FROM customer_documents WHERE id = ?`, [doc.id]);
  res.json({ ok: true });
});

export default router;
