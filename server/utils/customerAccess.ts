import { pool } from '../db.js';
import type { AuthUser } from '../middleware/auth.js';

export function normalizeMobile(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits.slice(-10);
}

export function normalizeAadhaar(raw: string): string {
  return String(raw || '').replace(/\D/g, '').slice(0, 12);
}

export function canViewAllCustomers(user: AuthUser): boolean {
  return (
    user.role === 'super_admin' ||
    user.role === 'admin' ||
    Boolean(user.permissions?.can_view_all_customers)
  );
}

export async function getAuthorizedCustomer(customerId: string, user: AuthUser) {
  const [rows] = await pool.query<any[]>(`SELECT * FROM customers WHERE id = ? LIMIT 1`, [
    customerId,
  ]);
  if (rows.length === 0) return { status: 404 as const, customer: null };

  const customer = rows[0];
  if (!canViewAllCustomers(user) && customer.owner_user_id !== user.id) {
    return { status: 403 as const, customer: null };
  }

  return { status: 200 as const, customer };
}

export function parseJsonField<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

export function advanceDueDate(
  currentDate: Date | string,
  frequency: 'monthly' | 'quarterly' | 'half_yearly' | 'yearly'
): string {
  let base: Date;
  if (currentDate instanceof Date) {
    base = new Date(
      Date.UTC(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate())
    );
  } else {
    base = new Date(`${String(currentDate).slice(0, 10)}T00:00:00Z`);
  }
  if (Number.isNaN(base.getTime())) {
    const now = new Date();
    base = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  }
  const monthsToAdd =
    frequency === 'monthly'
      ? 1
      : frequency === 'quarterly'
        ? 3
        : frequency === 'half_yearly'
          ? 6
          : 12;
  base.setUTCMonth(base.getUTCMonth() + monthsToAdd);
  return base.toISOString().slice(0, 10);
}
