import { apiUrl, beginApiRequest, endApiRequest, getAuthToken } from './client';

export async function downloadTapalPdf(options: {
  source: 'relatives' | 'customers';
  q?: string;
  village?: string;
  ids?: string[];
}) {
  const params = new URLSearchParams();
  params.set('source', options.source);
  if (options.q) params.set('q', options.q);
  if (options.village) params.set('village', options.village);
  if (options.ids && options.ids.length > 0) params.set('ids', options.ids.join(','));

  const token = getAuthToken();
  beginApiRequest();
  try {
    const res = await fetch(apiUrl(`/tapal/pdf?${params.toString()}`), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error || 'Failed to generate Tapal PDF');
    }

    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tapal-${options.source}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  } finally {
    endApiRequest();
  }
}
