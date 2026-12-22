import { useState } from 'react';
import { Check, Edit3, History, Plus, Trash2 } from 'lucide-react';
import { WhatsAppIcon } from './WhatsAppIcon';
import { deletePortfolio, fetchPortfolioLogs } from '../api/portfolios';
import { buildWhatsAppLink } from '../api/templates';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import { formatDisplayDate } from '../utils/dateHelpers';
import { getStatusMeta } from '../utils/policyStatus';
import { MarkPaidModal } from './MarkPaidModal';
import { PortfolioFormModal } from './PortfolioFormModal';
import type { Customer, PaymentLog, Portfolio } from '../types/domain';

export function PortfolioTab({
  customer,
  portfolios,
  onChanged,
}: {
  customer: Customer;
  portfolios: Portfolio[];
  onChanged: () => void;
}) {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const canDelete =
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    Boolean(user?.permissions?.can_delete);

  const [showAdd, setShowAdd] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<Portfolio | null>(null);
  const [payingPortfolio, setPayingPortfolio] = useState<Portfolio | null>(null);
  const [openLogsId, setOpenLogsId] = useState<string | null>(null);
  const [logsMap, setLogsMap] = useState<Record<string, PaymentLog[]>>({});

  const toggleLogs = async (portfolioId: string) => {
    if (openLogsId === portfolioId) {
      setOpenLogsId(null);
      return;
    }
    setOpenLogsId(portfolioId);
    const res = await fetchPortfolioLogs(portfolioId);
    setLogsMap((prev) => ({ ...prev, [portfolioId]: res.logs }));
  };

  const handleWhatsApp = async (p: Portfolio) => {
    const pendingList = p.pendingInstallments || [];
    const pendingSummary =
      pendingList.length > 0
        ? `બાકી હપ્તા (${pendingList.length}): ${pendingList.map((i) => i.label).join(', ')} — કુલ ₹${Number(
            p.pendingTotalAmount || p.amount
          ).toLocaleString('en-IN')}`
        : undefined;

    const res = await buildWhatsAppLink({
      mobile: customer.mobile,
      name: customer.name,
      holder_name: p.holder_name && p.holder_name !== customer.name ? p.holder_name : undefined,
      business_type: p.business_type,
      policy_no: p.reference_number,
      amount: p.pendingTotalAmount && p.pendingTotalAmount > 0 ? p.pendingTotalAmount : p.amount,
      due_date: p.due_date,
      expiry_date: p.expiry_date || undefined,
      pending_summary: pendingSummary,
      language: lang,
    });
    window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          {t('addPolicy')}
        </button>
      </div>

      {portfolios.length === 0 ? (
        <div className="text-sm text-slate-500 py-6 text-center">{t('noRecords')}</div>
      ) : (
        <div className="space-y-3">
          {portfolios.map((p) => {
            const st = getStatusMeta(p.computed_status || p.status, lang);
            const pendingList = p.pendingInstallments || [];
            const upcomingList = p.upcomingInstallments || [];
            const isLogsOpen = openLogsId === p.id;
            const logs = logsMap[p.id] || [];

            return (
              <div
                key={p.id}
                className="bg-white rounded-2xl p-4 border border-[#E5DEC9] space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#0B2341] text-white text-xs font-medium">
                        {p.business_type}
                      </span>
                      <span className="font-bold text-sm text-[#0B2341]">{p.reference_number}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${st.badgeClass}`}>
                        {st.label}
                      </span>
                      {p.holder_name && (
                        <span className="px-2 py-0.5 rounded-md bg-[#FAF7F0] border border-[#D4AF37]/40 text-[11px] text-[#0B2341]">
                          {p.holder_name}
                        </span>
                      )}
                      {Boolean(p.is_sip_topup_eligible) && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-100 text-[#8C6D24] text-[11px] font-medium">
                          SIP Top-Up
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-600">
                      {p.plan_or_fund_name ? `${p.plan_or_fund_name} • ` : ''}
                      ₹{Number(p.amount).toLocaleString('en-IN')} ({p.frequency})
                      {p.sum_assured ? ` • Cover/IDV: ₹${Number(p.sum_assured).toLocaleString('en-IN')}` : ''}
                      {p.nominee_name ? ` • Nominee: ${p.nominee_name}` : ''}
                    </div>

                    <div className="text-xs text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                      {p.start_date && <span>Start: {formatDisplayDate(p.start_date)}</span>}
                      {p.paid_upto_date && (
                        <span className="text-emerald-700 font-medium">
                          ✓ Paid Up To: {formatDisplayDate(p.paid_upto_date)}
                        </span>
                      )}
                      <span>
                        Next Due: <strong>{formatDisplayDate(p.due_date)}</strong>
                      </span>
                      {p.expiry_date && <span>Expiry/Maturity: {formatDisplayDate(p.expiry_date)}</span>}
                    </div>

                    {p.meta_details && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {p.meta_details.kyc_status && (
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                              p.meta_details.kyc_status === 'Pending'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            KYC: {p.meta_details.kyc_status}
                          </span>
                        )}
                        {p.meta_details.cover_type && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-[11px] text-slate-700">
                            {p.meta_details.vehicle_type || 'Vehicle'} • {p.meta_details.cover_type}
                            {p.meta_details.ncb ? ` (NCB ${p.meta_details.ncb})` : ''}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingPortfolio(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-300 text-xs font-medium text-[#0B2341] hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayingPortfolio(p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t('markPaid')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleWhatsApp(p)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1FB857] text-white text-xs font-medium cursor-pointer"
                    >
                      <WhatsAppIcon className="w-3.5 h-3.5" />
                      {t('sendWhatsApp')}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleLogs(p.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FAF7F0] border border-[#E5DEC9] text-xs text-[#0B2341] cursor-pointer"
                      title="Payment History"
                    >
                      <History className="w-3.5 h-3.5" />
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={async () => {
                          await deletePortfolio(p.id);
                          onChanged();
                        }}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {(pendingList.length > 0 || upcomingList.length > 0) && (
                  <div className="bg-[#FAF7F0] rounded-xl p-3 border border-[#E5DEC9] text-xs space-y-1.5">
                    {pendingList.length > 0 && (
                      <div className="text-red-700 font-medium">
                        બાકી હપ્તા ({pendingList.length}):{' '}
                        {pendingList.slice(0, 6).map((i) => i.label).join(', ')}
                        {pendingList.length > 6 ? ` +${pendingList.length - 6} more` : ''} — કુલ બાકી:{' '}
                        <strong>₹{Number(p.pendingTotalAmount || 0).toLocaleString('en-IN')}</strong>
                      </div>
                    )}
                    {upcomingList.length > 0 && (
                      <div className="text-slate-600">
                        આગામી શેડ્યૂલ: {upcomingList.map((u) => u.label).join(', ')}
                      </div>
                    )}
                  </div>
                )}

                {isLogsOpen && (
                  <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs space-y-1.5">
                    <div className="font-semibold text-[#0B2341]">પેમેન્ટ હિસ્ટ્રી (Payment Logs)</div>
                    {logs.length === 0 ? (
                      <div className="text-slate-500">હજી સુધી કોઈ પેમેન્ટ લોગ નથી.</div>
                    ) : (
                      logs.map((log) => (
                        <div key={log.id} className="flex justify-between text-slate-700">
                          <span>
                            {formatDisplayDate(log.paid_date)}
                            {log.remarks ? ` — ${log.remarks}` : ''}
                          </span>
                          <strong>₹{Number(log.amount).toLocaleString('en-IN')}</strong>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showAdd && (
        <PortfolioFormModal
          customerId={customer.id}
          customerName={customer.name}
          onClose={() => setShowAdd(false)}
          onSaved={() => {
            setShowAdd(false);
            onChanged();
          }}
        />
      )}

      {editingPortfolio && (
        <PortfolioFormModal
          customerId={customer.id}
          customerName={customer.name}
          initial={editingPortfolio}
          onClose={() => setEditingPortfolio(null)}
          onSaved={() => {
            setEditingPortfolio(null);
            onChanged();
          }}
        />
      )}

      {payingPortfolio && (
        <MarkPaidModal
          portfolio={payingPortfolio}
          onClose={() => setPayingPortfolio(null)}
          onPaid={() => {
            setPayingPortfolio(null);
            onChanged();
          }}
        />
      )}
    </div>
  );
}
