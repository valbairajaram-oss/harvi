import { apiFetch } from './client';
import type { DashboardData, InteractionType, ReminderType, Visit, VisitBusinessType } from '../types/domain';

export function fetchDashboard(silent = false) {
  return apiFetch<DashboardData>('/visits/dashboard', { silent });
}

export function createVisit(payload: {
  customer_id: string;
  business_type: VisitBusinessType;
  interaction_type: InteractionType;
  visited_at?: string;
  discussion_notes: string;
  reminder_at?: string | null;
  reminder_type?: ReminderType | null;
  followup_note?: string | null;
}) {
  return apiFetch<{ visit: Visit }>('/visits', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateVisitAction(
  id: string,
  payload: {
    action?: 'confirm_alarm' | 'snooze_alarm' | 'complete_followup';
    snooze_minutes?: number;
  }
) {
  return apiFetch<{ visit: Visit }>(`/visits/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
