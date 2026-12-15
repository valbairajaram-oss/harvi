import React, { useState } from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import * as XLSX from 'xlsx';
import { downloadBackup, uploadExcelFile } from '../api/importExport';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import type { BulkImportResult } from '../types/domain';

export function ImportExportPage() {
  const { user } = useAuth();
  const { t } = useI18n();
  const canExport =
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    Boolean(user?.permissions?.can_export);

  const [file, setFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<Record<string, unknown>[]>([]);
  const [result, setResult] = useState<BulkImportResult | null>(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] || null;
    setFile(picked);
    setResult(null);
    setError('');
    if (!picked) {
      setPreviewRows([]);
      return;
    }
    const buf = await picked.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array' });
    const first = wb.SheetNames[0];
    const rows = first ? XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[first]) : [];
    setPreviewRows(rows.slice(0, 5));
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await uploadExcelFile(file);
      setResult(res);
    } catch (err: any) {
      setError(err?.message || 'Import failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="bg-white rounded-2xl p-6 border border-[#E5DEC9] shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-[#B8923A]" />
          <h2 className="text-lg font-bold text-[#0B2341]">{t('importTitle')}</h2>
        </div>

        <p className="text-xs text-slate-600">
          Excel / CSV Columns supported: <code>name, mobile, village, birth_date, anniversary_date, pan_number, business_type, policy_no, plan_name, amount, frequency, due_date</code>
        </p>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {result && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm">
            Total Rows: <strong>{result.totalRows}</strong> • New Customers:{' '}
            <strong>{result.createdCustomers}</strong> • Existing Matched:{' '}
            <strong>{result.matchedCustomers}</strong> • Policies Added:{' '}
            <strong>{result.createdPortfolios}</strong> • Skipped:{' '}
            <strong>{result.skippedRows}</strong>
          </div>
        )}

        <form onSubmit={handleImport} className="space-y-3">
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFilePick}
            className="text-xs file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#0B2341] file:text-white file:text-xs cursor-pointer"
          />

          {previewRows.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAF7F0] text-[#0B2341]">
                  <tr>
                    {Object.keys(previewRows[0]).map((col) => (
                      <th key={col} className="px-3 py-2 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewRows.map((row, idx) => (
                    <tr key={idx}>
                      {Object.keys(previewRows[0]).map((col) => (
                        <td key={col} className="px-3 py-2 text-slate-600">
                          {String(row[col] ?? '')}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <button
            type="submit"
            disabled={!file || uploading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2341] text-white text-sm font-medium disabled:opacity-50 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Importing...' : 'Import Excel'}
          </button>
        </form>
      </div>

      {canExport && (
        <div className="bg-white rounded-2xl p-6 border border-[#E5DEC9] shadow-sm space-y-3">
          <h3 className="font-bold text-base text-[#0B2341]">Full Data Backup Export</h3>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => downloadBackup('xlsx')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => downloadBackup('json')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#0B2341] text-[#0B2341] text-sm font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download JSON
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
