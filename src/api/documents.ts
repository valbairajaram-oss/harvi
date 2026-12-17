import { apiFetch, apiUrl, getAuthToken } from './client';
import type { CustomerDocument, DocumentType } from '../types/domain';

export async function uploadCustomerDocuments(
  customerId: string,
  files: File[],
  meta: {
    document_type: DocumentType;
    document_title?: string;
    document_number?: string;
    notes?: string;
  }
) {
  const form = new FormData();
  files.forEach((f) => form.append('files', f));
  form.append('document_type', meta.document_type);
  if (meta.document_title) form.append('document_title', meta.document_title);
  if (meta.document_number) form.append('document_number', meta.document_number);
  if (meta.notes) form.append('notes', meta.notes);

  return apiFetch<{ documents: CustomerDocument[] }>(`/documents/${customerId}`, {
    method: 'POST',
    body: form,
  });
}

export function getDocumentFileUrl(docId: string, download = false) {
  const token = getAuthToken() || '';
  return apiUrl(`/documents/file/${docId}?token=${encodeURIComponent(token)}${download ? '&download=1' : ''}`);
}

export function deleteCustomerDocument(docId: string) {
  return apiFetch<{ ok: boolean }>(`/documents/${docId}`, { method: 'DELETE' });
}
