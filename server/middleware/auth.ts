import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';

export type UserRole = 'super_admin' | 'admin' | 'user';

export interface UserPermissions {
  can_view_all_customers?: boolean;
  can_export?: boolean;
  can_delete?: boolean;
  can_edit_settings?: boolean;
}

export interface AuthUser {
  id: string;
  name: string;
  login_id: string;
  role: UserRole;
  permissions: UserPermissions;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

export function signToken(user: Pick<AuthUser, 'id' | 'role'>): string {
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

export function isAdminOrSuper(user?: AuthUser | null): boolean {
  return user?.role === 'super_admin' || user?.role === 'admin';
}

export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string };
    const [rows] = await pool.query<any[]>(
      `SELECT id, name, login_id, role, permissions, is_active FROM users WHERE id = ? LIMIT 1`,
      [payload.sub]
    );

    if (rows.length === 0 || !rows[0].is_active) {
      res.status(401).json({ error: 'Account inactive or not found' });
      return;
    }

    const row = rows[0];
    req.user = {
      id: row.id,
      name: row.name,
      login_id: row.login_id,
      role: row.role,
      permissions: typeof row.permissions === 'string' ? JSON.parse(row.permissions) : row.permissions,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

export function requireSuperAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (req.user?.role !== 'super_admin') {
    res.status(403).json({ error: 'Super Admin access required' });
    return;
  }
  next();
}

export function requireAdmin(req: AuthRequest, res: Response, next: NextFunction) {
  if (!isAdminOrSuper(req.user)) {
    res.status(403).json({ error: 'Admin access required' });
    return;
  }
  next();
}
