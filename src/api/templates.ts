import { apiFetch } from './client';
import type { BusinessType, MessageTemplate } from '../types/domain';

export function listTemplates() {
  return apiFetch<{ templates: MessageTemplate[] }>('/templates');
}

export function updateTemplate(
  id: string,
  payload: { title?: string; body_template?: string; payment_steps?: string | null }
) {
  return apiFetch<{ template: MessageTemplate }>(`/templates/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function buildWhatsAppLink(payload: {
  mobile: string;
  name: string;
  holder_name?: string;
  business_type: BusinessType | 'Birthday' | 'Anniversary';
  policy_no?: string;
  amount?: number | string;
  due_date?: string;
  expiry_date?: string;
  pending_summary?: string;
  language?: 'gu' | 'en';
}) {
  return apiFetch<{ message: string; whatsappUrl: string }>('/templates/whatsapp-link', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
