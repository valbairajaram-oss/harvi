import { apiFetch, apiUrl, beginApiRequest, endApiRequest, getAuthToken } from './client';
import type { BulkImportResult } from '../types/domain';

export function uploadExcelFile(file: File) {
  const form = new FormData();
  form.append('file', file);
  return apiFetch<BulkImportResult>('/import/bulk', {
    method: 'POST',
    body: form,
  });
}

export async function downloadBackup(format: 'xlsx' | 'json') {
  const token = getAuthToken();
  beginApiRequest();
  try {
    const res = await fetch(apiUrl(`/export/backup?format=${format}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Backup export failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = format === 'xlsx' ? 'harvi-vms-backup.xlsx' : 'harvi-vms-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  } finally {
    endApiRequest();
  }
}
