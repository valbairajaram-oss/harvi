import { apiFetch } from './client';
import type { AuthUser } from '../types/domain';

export function loginRequest(login_id: string, password: string) {
  return apiFetch<{ token: string; user: AuthUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ login_id, password }),
  });
}

export function fetchMe() {
  return apiFetch<{ user: AuthUser }>('/auth/me');
}
