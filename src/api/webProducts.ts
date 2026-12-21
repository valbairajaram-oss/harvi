import { apiFetch } from './client';

export interface WebProduct {
  id: string;
  category: string;
  title: string;
  short_description: string;
  full_details: string;
  benefits: string[];
  image_url?: string | null;
  badge: string | null;
  is_active: boolean;
  sort_order: number;
}

export const WEB_PRODUCT_CATEGORIES = [
  'LIC',
  'Mutual Fund / SIP',
  'Vehicle Insurance',
  'Mediclaim',
  'Web & App Development',
] as const;

export const DEFAULT_PRODUCT_IMAGES: Record<string, string> = {
  LIC: '/products/lic.jpg',
  'Mutual Fund / SIP': '/products/sip.jpg',
  'Vehicle Insurance': '/products/vehicle.jpg',
  Mediclaim: '/products/mediclaim.jpg',
  'Web & App Development': '/products/webapp.jpg',
};

export function listWebProducts(options?: { category?: string; all?: boolean }) {
  const params = new URLSearchParams();
  if (options?.category && options.category !== 'All') params.set('category', options.category);
  if (options?.all) params.set('all', '1');
  const qs = params.toString();
  return apiFetch<{ categories: string[]; products: WebProduct[] }>(
    `/web-products${qs ? `?${qs}` : ''}`
  );
}

export function getWebProduct(id: string) {
  return apiFetch<{ product: WebProduct }>(`/web-products/${id}`);
}

export function createWebProduct(payload: {
  category: string;
  title: string;
  short_description: string;
  full_details: string;
  benefits: string[];
  image_url?: string | null;
  badge?: string | null;
  is_active?: boolean;
  sort_order?: number;
}) {
  return apiFetch<{ product: WebProduct }>('/web-products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateWebProduct(
  id: string,
  payload: Partial<{
    category: string;
    title: string;
    short_description: string;
    full_details: string;
    benefits: string[];
    image_url?: string | null;
    badge: string | null;
    is_active: boolean;
    sort_order: number;
  }>
) {
  return apiFetch<{ product: WebProduct }>(`/web-products/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteWebProduct(id: string) {
  return apiFetch<{ ok: boolean }>(`/web-products/${id}`, {
    method: 'DELETE',
  });
}
