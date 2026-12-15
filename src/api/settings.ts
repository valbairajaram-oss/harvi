import { apiFetch } from './client';
import type { AppSettings } from '../types/domain';

export function fetchSettings() {
  return apiFetch<{ settings: AppSettings }>('/settings');
}

export function updateSettings(payload: Partial<AppSettings>) {
  return apiFetch<{ settings: AppSettings }>('/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
