import React, { useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { markPortfolioPaid } from '../api/portfolios';
import { useI18n } from '../i18n';
import { formatDisplayDate, toDateInput } from '../utils/dateHelpers';
import type { Portfolio } from '../types/domain';

export function MarkPaidModal({
  portfolio,
  onClose,
  onPaid,
}: {
  portfolio: Portfolio;
  onClose: () => void;
  onPaid: () => void;
}) {
  const { lang, t } = useI18n();
  const [mode, setMode] = useState<'single' | 'upto'>('single');
  const [paidUptoDate, setPaidUptoDate] = useState(
    toDateInput(portfolio.paid_upto_date) || toDateInput(portfolio.due_date)
  );
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await markPortfolioPaid(portfolio.id, {
        mode,
        paid_upto_date: mode === 'upto' ? paidUptoDate : undefined,
        remarks: remarks.trim() || undefined,
      });
      onPaid();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5DEC9] shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B2341] text-white">
          <div className="font-bold text-sm">
            {t('markPaid')} — {portfolio.reference_number}
          </div>
          <button type="button" onClick={onClose} className="p-1 text-white/75 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-sm">
          <div className="text-xs text-slate-600 bg-[#FAF7F0] p-3 rounded-xl border border-[#E5DEC9]">
            Current Pending Due: <strong>{formatDisplayDate(portfolio.due_date)}</strong> • ₹
            {Number(portfolio.amount).toLocaleString('en-IN')} ({portfolio.frequency})
          </div>

          <div className="space-y-2">
            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="radio"
                name="paymode"
                checked={mode === 'single'}
                onChange={() => setMode('single')}
                className="mt-0.5"
              />
              <div>
                <div className="font-semibold text-xs text-[#0B2341]">
                  {lang === 'gu' ? 'ફક્ત 1 હપ્તો ભરાઈ ગયો' : 'Pay Next 1 Installment'}
                </div>
                <div className="text-[11px] text-slate-500">
                  {formatDisplayDate(portfolio.due_date)} હપ્તો Paid થશે અને આગલી તારીખ સેટ થશે.
                </div>
              </div>
            </label>

            <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="radio"
                name="paymode"
                checked={mode === 'upto'}
                onChange={() => setMode('upto')}
                className="mt-0.5"
              />
              <div className="flex-1">
                <div className="font-semibold text-xs text-[#0B2341]">
                  {lang === 'gu'
                    ? 'ચોક્કસ તારીખ/વર્ષ સુધી એકસાથે ભરાઈ ગયું (Paid Up To)'
                    : 'Mark Paid Up To Date (Bulk Past Periods)'}
                </div>
                <div className="text-[11px] text-slate-500 mb-2">
                  {lang === 'gu'
                    ? 'દા.ત. 2025 સુધી ભરાઈ ગયું હોય તો તે તારીખ પસંદ કરો એટલે 2026 બાકી બતાવશે.'
                    : 'Choose date/year completed (e.g. 2025) to jump next due to 2026+.'}
                </div>
                {mode === 'upto' && (
                  <input
                    type="date"
                    required
                    value={paidUptoDate}
                    onChange={(e) => setPaidUptoDate(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                )}
              </div>
            </label>
          </div>

          <input
            type="text"
            placeholder="Remarks / Receipt No. (optional)"
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-xs cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              {saving ? 'Updating...' : t('markPaid')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
