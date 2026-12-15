import { apiFetch } from './client';
import type {
  BusinessType,
  PaymentLog,
  PolicyStatus,
  Portfolio,
  PortfolioFrequency,
  PortfolioMeta,
} from '../types/domain';

export function fetchDuePortfolios(status = '') {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch<{
    dues: Portfolio[];
    allPortfoliosCount: number;
    licDays: number;
    sipDays: number;
  }>(`/portfolios/due${qs}`);
}

export function fetchPortfolioLogs(id: string) {
  return apiFetch<{ logs: PaymentLog[] }>(`/portfolios/${id}/logs`);
}

export interface PortfolioPayload {
  customer_id?: string;
  holder_name?: string | null;
  business_type: BusinessType;
  reference_number: string;
  plan_or_fund_name?: string | null;
  amount: number;
  sum_assured?: number | null;
  nominee_name?: string | null;
  frequency: PortfolioFrequency;
  start_date?: string | null;
  paid_upto_date?: string | null;
  due_date?: string | null;
  expiry_date?: string | null;
  is_sip_topup_eligible?: boolean;
  meta_details?: PortfolioMeta | null;
  status?: PolicyStatus;
  auto_advance_due?: boolean;
}

export function createPortfolio(payload: PortfolioPayload & { customer_id: string }) {
  return apiFetch<{ portfolio: Portfolio }>('/portfolios', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updatePortfolio(id: string, payload: Partial<PortfolioPayload>) {
  return apiFetch<{ portfolio: Portfolio }>(`/portfolios/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function markPortfolioPaid(
  id: string,
  payload: { mode?: 'single' | 'upto'; paid_upto_date?: string; paid_date?: string; amount?: number; remarks?: string } = {}
) {
  return apiFetch<{ portfolio: Portfolio; nextDueDate: string }>(`/portfolios/${id}/mark-paid`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function deletePortfolio(id: string) {
  return apiFetch<{ ok: boolean }>(`/portfolios/${id}`, { method: 'DELETE' });
}
