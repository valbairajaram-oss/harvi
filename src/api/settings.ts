import { apiFetch } from './client';
import type { AppSettings } from '../types/domain';

export interface PublicContactSettings {
  public_contact_name: string;
  public_whatsapp_phone: string;
  public_whatsapp_phone_2: string;
  public_website_label: string;
  office_address: string;
  office_map_url: string;
  show_web_app_category: boolean;
}

export function fetchPublicContactSettings() {
  return apiFetch<{ contact: PublicContactSettings }>('/settings/public');
}

export function fetchSettings() {
  return apiFetch<{ settings: AppSettings }>('/settings');
}

export function updateSettings(payload: Partial<AppSettings>) {
  return apiFetch<{ settings: AppSettings }>('/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
