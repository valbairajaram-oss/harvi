import React, { useState } from 'react';
import { X } from 'lucide-react';
import { createPortfolio, updatePortfolio } from '../api/portfolios';
import { useI18n } from '../i18n';
import { toDateInput } from '../utils/dateHelpers';
import type {
  BusinessType,
  PolicyStatus,
  Portfolio,
  PortfolioFrequency,
  PortfolioMeta,
} from '../types/domain';

export function PortfolioFormModal({
  customerId,
  customerName,
  initial,
  onClose,
  onSaved,
}: {
  customerId: string;
  customerName?: string;
  initial?: Portfolio | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { lang, t } = useI18n();
  const [businessType, setBusinessType] = useState<BusinessType>(initial?.business_type || 'LIC');
  const [holderName, setHolderName] = useState(initial?.holder_name || customerName || '');
  const [refNo, setRefNo] = useState(initial?.reference_number || '');
  const [planName, setPlanName] = useState(initial?.plan_or_fund_name || '');
  const [amount, setAmount] = useState(initial?.amount ? String(initial.amount) : '');
  const [sumAssured, setSumAssured] = useState(
    initial?.sum_assured ? String(initial.sum_assured) : ''
  );
  const [nomineeName, setNomineeName] = useState(initial?.nominee_name || '');
  const [frequency, setFrequency] = useState<PortfolioFrequency>(initial?.frequency || 'yearly');
  const [startDate, setStartDate] = useState(toDateInput(initial?.start_date));
  const [paidUptoDate, setPaidUptoDate] = useState(toDateInput(initial?.paid_upto_date));
  const [dueDate, setDueDate] = useState(toDateInput(initial?.due_date));
  const [expiryDate, setExpiryDate] = useState(toDateInput(initial?.expiry_date));
  const [autoAdvanceFromPaidUpto, setAutoAdvanceFromPaidUpto] = useState(false);
  const [status, setStatus] = useState<PolicyStatus>(
    (initial?.computed_status || (initial?.status === 'active' ? 'paid' : initial?.status) || 'paid') as PolicyStatus
  );
  const [topup, setTopup] = useState(Boolean(initial?.is_sip_topup_eligible));
  const [meta, setMeta] = useState<PortfolioMeta>(initial?.meta_details || {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        holder_name: holderName.trim() || null,
        business_type: businessType,
        reference_number: refNo.trim(),
        plan_or_fund_name: planName.trim() || null,
        amount: Number(amount || 0),
        sum_assured: sumAssured ? Number(sumAssured) : null,
        nominee_name: nomineeName.trim() || null,
        frequency,
        start_date: startDate || null,
        paid_upto_date: paidUptoDate || null,
        due_date: dueDate || null,
        expiry_date: expiryDate || null,
        is_sip_topup_eligible: topup,
        meta_details: meta,
        status,
        auto_advance_due: autoAdvanceFromPaidUpto,
      };
      if (initial) {
        await updatePortfolio(initial.id, payload);
      } else {
        await createPortfolio({ ...payload, customer_id: customerId });
      }
      onSaved();
    } catch (err: any) {
      setError(err?.message || 'Failed to save policy');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-[#E5DEC9] shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-bold text-base text-[#0B2341]">
            {initial
              ? lang === 'gu'
                ? 'પોલિસી / SIP વિગત સુધારો (Edit)'
                : 'Edit Policy / SIP'
              : t('addPolicy')}
          </h3>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-sm">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">Business *</label>
              <select
                value={businessType}
                onChange={(e) => setBusinessType(e.target.value as BusinessType)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="LIC">LIC</option>
                <option value="Mutual Fund">Mutual Fund</option>
                <option value="Vehicle Insurance">Vehicle Insurance</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {lang === 'gu' ? 'પોલિસી ધારક (Holder Name)' : 'Holder / Family Name'}
              </label>
              <input
                type="text"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Self / Spouse / Child"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {businessType === 'Vehicle Insurance'
                  ? 'Vehicle Reg. No. *'
                  : businessType === 'Mutual Fund'
                    ? 'Folio No. *'
                    : 'Policy No. *'}
              </label>
              <input
                type="text"
                required
                value={refNo}
                onChange={(e) => setRefNo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {businessType === 'Vehicle Insurance'
                  ? 'Insurer & Model'
                  : businessType === 'Mutual Fund'
                    ? 'Fund / Scheme Name'
                    : 'LIC Plan Name'}
              </label>
              <input
                type="text"
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {lang === 'gu' ? 'હપ્તાની રકમ (₹) *' : 'Installment Amount (₹) *'}
              </label>
              <input
                type="number"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {businessType === 'Vehicle Insurance' ? 'IDV (₹)' : 'Sum Assured / Target (₹)'}
              </label>
              <input
                type="number"
                value={sumAssured}
                onChange={(e) => setSumAssured(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">Frequency</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as PortfolioFrequency)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="monthly">Monthly (SIP / NACH)</option>
                <option value="quarterly">Quarterly (3 મહિના)</option>
                <option value="half_yearly">Half-Yearly (6 મહિના)</option>
                <option value="yearly">Yearly (વાર્ષિક)</option>
                <option value="one_time">One-Time (Lumpsum)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {lang === 'gu' ? 'વારસદાર (Nominee)' : 'Nominee Name'}
              </label>
              <input
                type="text"
                value={nomineeName}
                onChange={(e) => setNomineeName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PolicyStatus)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="paid">ભરાઈ ગયું (Paid / Active)</option>
                <option value="due_soon">નજીકમાં ભરવાનું (Due Soon)</option>
                <option value="in_grace">ગ્રેસ પિરિયડ (In Grace)</option>
                <option value="overdue">બાકી / મુદત વીતી (Overdue)</option>
                <option value="lapsed">લેપ્સ / રિવાઈવલ (Lapsed)</option>
                <option value="matured">પૂર્ણ / મેચ્યોર (Matured)</option>
                <option value="closed">બંધ (Closed)</option>
              </select>
            </div>
          </div>

          <div className="bg-[#FAF7F0] rounded-xl p-3.5 border border-[#E5DEC9] space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-[#0B2341] mb-1">
                  Start Date (DOC)
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#0B2341] mb-1">
                  {lang === 'gu' ? 'ક્યાં સુધી ભરાયું (Paid Up To)' : 'Paid Up To Date'}
                </label>
                <input
                  type="date"
                  value={paidUptoDate}
                  onChange={(e) => setPaidUptoDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#0B2341] mb-1">
                  {lang === 'gu' ? 'હવે બાકી તારીખ (Next Due) *' : 'Next Due Date (FUP) *'}
                </label>
                <input
                  type="date"
                  required={!autoAdvanceFromPaidUpto}
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#0B2341] mb-1">
                  Expiry / Maturity Date
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs"
                />
              </div>
            </div>

            {paidUptoDate && (
              <label className="inline-flex items-center gap-2 text-xs text-[#8C6D24] font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoAdvanceFromPaidUpto}
                  onChange={(e) => setAutoAdvanceFromPaidUpto(e.target.checked)}
                />
                {lang === 'gu'
                  ? 'Paid Up To તારીખ પછીની Next Due તારીખ આપમેળે સેટ કરો (દા.ત. 2025 પછી 2026)'
                  : 'Auto-calculate Next Due Date immediately after Paid Up To Date'}
              </label>
            )}
          </div>

          {businessType === 'LIC' && (
            <div className="grid grid-cols-3 gap-2.5">
              <input
                type="number"
                placeholder="Term (Years)"
                value={meta.term || ''}
                onChange={(e) => setMeta({ ...meta, term: Number(e.target.value) || undefined })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="number"
                placeholder="PPT (Pay Years)"
                value={meta.ppt || ''}
                onChange={(e) => setMeta({ ...meta, ppt: Number(e.target.value) || undefined })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <input
                type="number"
                placeholder="Grace Days (30/15)"
                value={meta.grace_days || ''}
                onChange={(e) =>
                  setMeta({ ...meta, grace_days: Number(e.target.value) || undefined })
                }
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          )}

          {businessType === 'Vehicle Insurance' && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <input
                type="text"
                placeholder="Insurer (ICICI/HDFC)"
                value={meta.insurer || ''}
                onChange={(e) => setMeta({ ...meta, insurer: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
              <select
                value={meta.cover_type || 'Comprehensive'}
                onChange={(e) =>
                  setMeta({ ...meta, cover_type: e.target.value as PortfolioMeta['cover_type'] })
                }
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              >
                <option value="Comprehensive">Comprehensive (Full)</option>
                <option value="Third Party">Third Party (TP)</option>
                <option value="OD">Own Damage (OD)</option>
              </select>
              <select
                value={meta.vehicle_type || 'Car'}
                onChange={(e) =>
                  setMeta({ ...meta, vehicle_type: e.target.value as PortfolioMeta['vehicle_type'] })
                }
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              >
                <option value="Car">Car</option>
                <option value="Two Wheeler">Two Wheeler</option>
                <option value="Commercial">Commercial / Tractor</option>
              </select>
              <input
                type="text"
                placeholder="NCB % (e.g. 20%)"
                value={meta.ncb || ''}
                onChange={(e) => setMeta({ ...meta, ncb: e.target.value })}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          )}

          {businessType === 'Mutual Fund' && (
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={meta.investment_type || 'SIP'}
                onChange={(e) =>
                  setMeta({
                    ...meta,
                    investment_type: e.target.value as PortfolioMeta['investment_type'],
                  })
                }
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              >
                <option value="SIP">SIP</option>
                <option value="Lumpsum">Lumpsum</option>
                <option value="STP">STP</option>
                <option value="SWP">SWP</option>
              </select>
              <select
                value={meta.kyc_status || 'Validated'}
                onChange={(e) =>
                  setMeta({ ...meta, kyc_status: e.target.value as PortfolioMeta['kyc_status'] })
                }
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
              >
                <option value="Validated">KYC Validated</option>
                <option value="Pending">KYC Pending</option>
              </select>
              <label className="inline-flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={meta.nominee_updated !== false}
                  onChange={(e) => setMeta({ ...meta, nominee_updated: e.target.checked })}
                />
                Nominee Updated
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={topup}
                  onChange={(e) => setTopup(e.target.checked)}
                />
                SIP Top-Up Eligible
              </label>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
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
              className="px-5 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
