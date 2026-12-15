import React, { useState } from 'react';
import { Download, Eye, FileText, Trash2, Upload, X } from 'lucide-react';
import {
  deleteCustomerDocument,
  getDocumentFileUrl,
  uploadCustomerDocuments,
} from '../api/documents';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import { formatDisplayDateTime } from '../utils/dateHelpers';
import type { Customer, CustomerDocument, DocumentType } from '../types/domain';

const DOC_TYPES: DocumentType[] = [
  'PAN Card',
  'Aadhaar Card',
  'Photo',
  'Policy Copy',
  'KYC / Cheque',
  'RC / Vehicle',
  'Other',
];

export function DocumentVault({
  customer,
  documents,
  onChanged,
}: {
  customer: Customer;
  documents: CustomerDocument[];
  onChanged: () => void;
}) {
  const { user } = useAuth();
  const { t } = useI18n();
  const canDelete =
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    Boolean(user?.permissions?.can_delete);

  const [files, setFiles] = useState<File[]>([]);
  const [docType, setDocType] = useState<DocumentType>('PAN Card');
  const [docTitle, setDocTitle] = useState('');
  const [docNumber, setDocNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [previewDoc, setPreviewDoc] = useState<CustomerDocument | null>(null);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (files.length === 0) return;
    setError('');
    setUploading(true);
    try {
      await uploadCustomerDocuments(customer.id, files, {
        document_type: docType,
        document_title: docTitle || undefined,
        document_number: docNumber || undefined,
        notes: notes || undefined,
      });
      setFiles([]);
      setDocTitle('');
      setDocNumber('');
      setNotes('');
      onChanged();
    } catch (err: any) {
      setError(err?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={handleUpload}
        className="bg-[#FAF7F0] rounded-2xl p-4 border border-[#E5DEC9] space-y-3"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="font-semibold text-sm text-[#0B2341]">{t('uploadDocs')}</div>
          <div className="text-xs text-slate-600">
            {customer.name} • {customer.mobile}
          </div>
        </div>

        {error && <div className="text-xs text-red-600">{error}</div>}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as DocumentType)}
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm"
          >
            {DOC_TYPES.map((dt) => (
              <option key={dt} value={dt}>
                {dt}
              </option>
            ))}
          </select>
          <input
            type="text"
            placeholder="Title (optional)"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm"
          />
          <input
            type="text"
            placeholder="PAN / Aadhaar / Policy No."
            value={docNumber}
            onChange={(e) => setDocNumber(e.target.value.toUpperCase())}
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm uppercase"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-center">
          <input
            type="file"
            multiple
            accept="image/*,application/pdf"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
            className="text-xs file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:bg-[#0B2341] file:text-white file:text-xs cursor-pointer"
          />
          <input
            type="text"
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm"
          />
        </div>

        {files.length > 0 && (
          <div className="text-xs text-[#8C6D24] font-medium">
            {files.length} file(s) selected: {files.map((f) => f.name).join(', ')}
          </div>
        )}

        <button
          type="submit"
          disabled={uploading || files.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium disabled:opacity-50 cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          {uploading ? 'Uploading...' : t('uploadDocs')}
        </button>
      </form>

      {documents.length === 0 ? (
        <div className="text-sm text-slate-500 py-6 text-center">{t('noRecords')}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="bg-white rounded-2xl p-4 border border-[#E5DEC9] flex flex-col justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-[#B8923A]" />
                </div>
                <div className="min-w-0">
                  <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-[11px] font-medium text-[#0B2341]">
                    {doc.document_type}
                  </span>
                  <div className="font-semibold text-sm text-[#0B2341] truncate mt-1">
                    {doc.document_title}
                  </div>
                  {doc.document_number && (
                    <div className="text-xs font-mono text-[#8C6D24]">{doc.document_number}</div>
                  )}
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {doc.file_name} • {formatDisplayDateTime(doc.uploaded_at)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPreviewDoc(doc)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FAF7F0] text-xs font-medium text-[#0B2341] cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {t('preview')}
                </button>
                <a
                  href={getDocumentFileUrl(doc.id, true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-xs font-medium text-[#0B2341]"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t('download')}
                </a>
                {canDelete && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteCustomerDocument(doc.id);
                      onChanged();
                    }}
                    className="ml-auto p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl bg-white rounded-2xl overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3 bg-[#0B2341] text-white">
              <div className="text-sm font-semibold truncate">{previewDoc.document_title}</div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 max-h-[80vh] overflow-auto flex justify-center">
              {previewDoc.file_type.startsWith('image/') ? (
                <img
                  src={getDocumentFileUrl(previewDoc.id)}
                  alt={previewDoc.document_title}
                  className="max-h-[72vh] rounded-lg object-contain"
                />
              ) : (
                <iframe
                  src={getDocumentFileUrl(previewDoc.id)}
                  title={previewDoc.document_title}
                  className="w-full h-[72vh] rounded-lg bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
