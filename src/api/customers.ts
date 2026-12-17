import { apiFetch, apiUrl, beginApiRequest, endApiRequest, getAuthToken } from './client';
import type { Customer, CustomerDocument, Portfolio, Visit } from '../types/domain';

export function listCustomers(params: {
  q?: string;
  village?: string;
  business?: string;
  owner_user_id?: string;
}) {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.village) sp.set('village', params.village);
  if (params.business) sp.set('business', params.business);
  if (params.owner_user_id) sp.set('owner_user_id', params.owner_user_id);
  const qs = sp.toString();
  return apiFetch<{ customers: Customer[] }>(`/customers${qs ? `?${qs}` : ''}`);
}

export function listVillages() {
  return apiFetch<{ villages: string[] }>('/customers/villages');
}

export function listFilterUsers() {
  return apiFetch<{ users: { id: string; name: string; login_id: string; role: string }[] }>(
    '/customers/filter-users'
  );
}

export function getCustomerDetail(id: string) {
  return apiFetch<{
    customer: Customer;
    visits: Visit[];
    portfolios: Portfolio[];
    documents: CustomerDocument[];
  }>(`/customers/${id}`);
}

export async function createCustomer(payload: Partial<Customer>) {
  const token = getAuthToken();
  beginApiRequest();
  try {
    const res = await fetch(apiUrl('/customers'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 409 && data.existingCustomer) {
      return { duplicate: true as const, customer: data.existingCustomer as Customer };
    }
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return { duplicate: false as const, customer: data.customer as Customer };
  } finally {
    endApiRequest();
  }
}

export function updateCustomer(id: string, payload: Partial<Customer>) {
  return apiFetch<{ customer: Customer }>(`/customers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteCustomer(id: string) {
  return apiFetch<{ ok: boolean }>(`/customers/${id}`, { method: 'DELETE' });
}
