import { apiFetch } from './client';
import type { AuthUser, UserPermissions, UserRole } from '../types/domain';

export function listUsers() {
  return apiFetch<{ users: AuthUser[] }>('/users');
}

export function createUser(payload: {
  name: string;
  login_id: string;
  password: string;
  role: UserRole;
  permissions: UserPermissions;
}) {
  return apiFetch<{ user: AuthUser }>('/users', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateUser(
  id: string,
  payload: {
    name?: string;
    login_id?: string;
    role?: UserRole;
    is_active?: boolean;
    permissions?: UserPermissions;
    new_password?: string;
  }
) {
  return apiFetch<{ ok: boolean }>(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteUser(id: string) {
  return apiFetch<{ ok: boolean }>(`/users/${id}`, {
    method: 'DELETE',
  });
}
