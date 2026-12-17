import { apiFetch, apiUrl, beginApiRequest, endApiRequest, getAuthToken } from './client';
import type { RelativeItem, RelativesTotals } from '../types/domain';

export function listRelatives(params: {
  q?: string;
  village?: string;
  relation?: string;
  invite_mode?: string;
  invited?: string;
}) {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.village) sp.set('village', params.village);
  if (params.relation) sp.set('relation', params.relation);
  if (params.invite_mode) sp.set('invite_mode', params.invite_mode);
  if (params.invited) sp.set('invited', params.invited);
  const qs = sp.toString();
  return apiFetch<{
    relatives: RelativeItem[];
    villages: string[];
    relations: string[];
    totals: RelativesTotals;
  }>(`/relatives${qs ? `?${qs}` : ''}`);
}

export function createRelative(payload: Partial<RelativeItem>) {
  return apiFetch<{ relative: RelativeItem }>('/relatives', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateRelative(id: string, payload: Partial<RelativeItem>) {
  return apiFetch<{ relative: RelativeItem }>(`/relatives/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function resetAllInvited() {
  return apiFetch<{ ok: boolean }>('/relatives/reset-invited', { method: 'POST' });
}

export function deleteRelative(id: string) {
  return apiFetch<{ ok: boolean }>(`/relatives/${id}`, { method: 'DELETE' });
}

export async function downloadRelativesExcel(params: {
  q?: string;
  village?: string;
  relation?: string;
  invite_mode?: string;
  invited?: string;
}) {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.village) sp.set('village', params.village);
  if (params.relation) sp.set('relation', params.relation);
  if (params.invite_mode) sp.set('invite_mode', params.invite_mode);
  if (params.invited) sp.set('invited', params.invited);
  const token = getAuthToken();
  beginApiRequest();
  try {
    const res = await fetch(apiUrl(`/relatives/export?${sp.toString()}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'harvi-kankotri-list.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  } finally {
    endApiRequest();
  }
}
