import { apiFetch, apiUrl, beginApiRequest, endApiRequest, getAuthToken } from './client';
import type { LedgerEntry, LedgerSummary } from '../types/domain';

export function listLedger(params: {
  month?: string;
  entry_type?: string;
  category?: string;
  q?: string;
}) {
  const sp = new URLSearchParams();
  if (params.month) sp.set('month', params.month);
  if (params.entry_type) sp.set('entry_type', params.entry_type);
  if (params.category) sp.set('category', params.category);
  if (params.q) sp.set('q', params.q);
  const qs = sp.toString();
  return apiFetch<{ entries: LedgerEntry[]; summary: LedgerSummary; categories: string[] }>(
    `/ledger${qs ? `?${qs}` : ''}`
  );
}

export function createLedgerEntry(payload: Partial<LedgerEntry>) {
  return apiFetch<{ entry: LedgerEntry }>('/ledger', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateLedgerEntry(id: string, payload: Partial<LedgerEntry>) {
  return apiFetch<{ entry: LedgerEntry }>(`/ledger/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteLedgerEntry(id: string) {
  return apiFetch<{ ok: boolean }>(`/ledger/${id}`, { method: 'DELETE' });
}

export async function downloadLedgerExcel(params: {
  month?: string;
  entry_type?: string;
  category?: string;
  q?: string;
}) {
  const sp = new URLSearchParams();
  if (params.month) sp.set('month', params.month);
  if (params.entry_type) sp.set('entry_type', params.entry_type);
  if (params.category) sp.set('category', params.category);
  if (params.q) sp.set('q', params.q);
  const token = getAuthToken();
  beginApiRequest();
  try {
    const res = await fetch(apiUrl(`/ledger/export?${sp.toString()}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'harvi-income-expense.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  } finally {
    endApiRequest();
  }
}
