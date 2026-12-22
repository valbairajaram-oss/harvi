import { useCallback, useEffect, useState } from 'react';
import {
  BellRing,
  Cake,
  CalendarClock,
  Check,
  Edit3,
  FileText,
  IndianRupee,
  Phone,
  Search,
} from 'lucide-react';
import { fetchDuePortfolios } from '../api/portfolios';
import { buildWhatsAppLink } from '../api/templates';
import { updateVisitAction } from '../api/visits';
import { MarkPaidModal } from '../components/MarkPaidModal';
import { PortfolioFormModal } from '../components/PortfolioFormModal';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import { formatDisplayDate, formatDisplayDateTime } from '../utils/dateHelpers';
import { getStatusMeta } from '../utils/policyStatus';
import type { AppSettings, DashboardData, Portfolio, Visit } from '../types/domain';

export function DashboardPage({
  settings,
  dashboard,
  onRefreshDashboard,
  onOpenCustomerNote,
  onSearchCustomers,
}: {
  settings: AppSettings | null;
  dashboard: DashboardData | null;
  onRefreshDashboard: () => void;
  onOpenCustomerNote: (customerId: string, visitId?: string) => void;
  onSearchCustomers: (query: string) => void;
}) {
  const { user } = useAuth();
  const { lang, t } = useI18n();
  const [dues, setDues] = useState<Portfolio[]>([]);
  const [businessFilter, setBusinessFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [quickSearch, setQuickSearch] = useState('');
  const [editingPortfolio, setEditingPortfolio] = useState<Portfolio | null>(null);
  const [payingPortfolio, setPayingPortfolio] = useState<Portfolio | null>(null);

  const loadDues = useCallback(() => {
    fetchDuePortfolios(statusFilter)
      .then((res) => setDues(res.dues))
      .catch(() => {});
  }, [statusFilter]);

  useEffect(() => {
    loadDues();
  }, [loadDues, dashboard]);

  const advanceDays = dashboard?.advanceDays ?? settings?.call_reminder_advance_days ?? 1;
  const todayList = (dashboard?.todayReminders || []).filter(
    (v) => businessFilter === 'All' || v.business_type === businessFilter
  );
  const advanceList = (dashboard?.advanceReminders || []).filter(
    (v) => businessFilter === 'All' || v.business_type === businessFilter
  );
  const filteredDues = dues.filter(
    (d) => businessFilter === 'All' || d.business_type === businessFilter
  );
  const celebrations = dashboard?.celebrations || [];

  const cards = [
    { label: t('cardTodayCalls'), value: todayList.length, icon: BellRing, color: 'text-[#0B2341] bg-blue-50' },
    {
      label: `${t('cardAdvanceCalls')} (${advanceDays} ${t('daysBefore')})`,
      value: advanceList.length,
      icon: CalendarClock,
      color: 'text-[#8C6D24] bg-amber-50',
    },
    { label: t('cardBirthdays'), value: celebrations.length, icon: Cake, color: 'text-pink-700 bg-pink-50' },
    {
      label: t('cardPendingDues'),
      value: filteredDues.length,
      icon: IndianRupee,
      color: 'text-emerald-700 bg-emerald-50',
    },
  ];

  const renderReminderRow = (v: Visit) => (
    <div
      key={v.id}
      className="bg-white rounded-xl p-3.5 border border-[#E5DEC9] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-sm text-[#0B2341]">{v.customer_name}</span>
          <span className="px-2 py-0.5 rounded bg-[#FAF7F0] text-[11px] font-medium text-[#8C6D24]">
            {v.business_type}
          </span>
        </div>
        <div className="text-xs text-slate-600 mt-0.5">
          {v.customer_mobile}
          {v.customer_village ? ` • ${v.customer_village}` : ''} •{' '}
          <strong>{formatDisplayDateTime(v.reminder_at)}</strong>
        </div>
        <div className="text-xs text-slate-700 mt-1 line-clamp-1">
          {v.followup_note || v.discussion_notes}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
        {v.customer_mobile && (
          <a
            href={`tel:${v.customer_mobile}`}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-medium"
          >
            <Phone className="w-3.5 h-3.5" />
            {t('callNow')}
          </a>
        )}
        <button
          type="button"
          onClick={() => onOpenCustomerNote(v.customer_id, v.id)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5 text-[#E5C76B]" />
          {t('goToNote')}
        </button>
        <button
          type="button"
          onClick={async () => {
            await updateVisitAction(v.id, { action: 'complete_followup' });
            onRefreshDashboard();
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          {t('markDone')}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5DEC9] shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#0B2341]">
            {t('welcomeBack')}, {user?.name}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {['All', 'LIC', 'Mutual Fund', 'Vehicle Insurance'].map((b) => (
              <button
                key={b}
                type="button"
                onClick={() => setBusinessFilter(b)}
                className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                  businessFilter === b
                    ? 'bg-[#0B2341] text-white border-[#0B2341]'
                    : 'bg-[#FAF7F0] text-[#0B2341] border-[#D4AF37]/40'
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (quickSearch.trim()) onSearchCustomers(quickSearch.trim());
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={quickSearch}
              onChange={(e) => setQuickSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
          >
            Search
          </button>
        </form>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white rounded-2xl p-4 border border-[#E5DEC9] shadow-sm flex items-center gap-3"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl font-bold text-[#0B2341]">{card.value}</div>
                <div className="text-[11px] text-slate-600">{card.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-2.5">
          <h3 className="font-bold text-sm text-[#0B2341]">{t('cardTodayCalls')}</h3>
          {todayList.length === 0 ? (
            <div className="bg-white rounded-xl p-4 border border-[#E5DEC9] text-xs text-slate-500">
              {t('noRecords')}
            </div>
          ) : (
            todayList.map(renderReminderRow)
          )}
        </div>

        <div className="space-y-2.5">
          <h3 className="font-bold text-sm text-[#8C6D24]">
            {t('cardAdvanceCalls')} ({advanceDays} {t('daysBefore')})
          </h3>
          {advanceList.length === 0 ? (
            <div className="bg-white rounded-xl p-4 border border-[#E5DEC9] text-xs text-slate-500">
              {t('noRecords')}
            </div>
          ) : (
            advanceList.map(renderReminderRow)
          )}
        </div>
      </div>

      {celebrations.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="font-bold text-sm text-pink-700">{t('cardBirthdays')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {celebrations.map((c) => {
              const type = c.birth_mmdd ? 'Birthday' : 'Anniversary';
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-xl p-3.5 border border-pink-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-sm text-[#0B2341]">{c.name}</div>
                    <div className="text-xs text-slate-600">
                      {c.birth_date ? `🎂 ${formatDisplayDate(c.birth_date)} ` : ''}
                      {c.anniversary_date ? `💐 ${formatDisplayDate(c.anniversary_date)}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await buildWhatsAppLink({
                        mobile: c.mobile,
                        name: c.name,
                        business_type: type,
                        language: lang,
                      });
                      window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-medium cursor-pointer"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    Wish
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-emerald-800">{t('cardPendingDues')}</h3>
          <div className="flex flex-wrap gap-1.5">
            {[
              { id: '', label: 'બાકી / નજીકના (Action Due)' },
              { id: 'overdue_or_lapsed', label: 'Overdue / Lapsed' },
              { id: 'in_grace', label: 'In Grace' },
              { id: 'due_soon', label: 'Due Soon' },
              { id: 'paid', label: 'Paid' },
              { id: 'all', label: 'All Policies' },
            ].map((sf) => (
              <button
                key={sf.id}
                type="button"
                onClick={() => setStatusFilter(sf.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                  statusFilter === sf.id
                    ? 'bg-[#0B2341] text-white border-[#0B2341]'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {sf.label}
              </button>
            ))}
          </div>
        </div>

        {filteredDues.length === 0 ? (
          <div className="bg-white rounded-xl p-4 border border-[#E5DEC9] text-xs text-slate-500">
            {t('noRecords')}
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredDues.map((d) => {
              const st = getStatusMeta(d.computed_status || d.status, lang);
              const pendingList = d.pendingInstallments || [];
              return (
                <div
                  key={d.id}
                  className="bg-white rounded-xl p-3.5 border border-[#E5DEC9] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenCustomerNote(d.customer_id)}
                        className="font-bold text-sm text-[#0B2341] hover:underline cursor-pointer"
                      >
                        {d.customer_name}
                      </button>
                      <span className="px-2 py-0.5 rounded bg-[#0B2341] text-white text-[11px]">
                        {d.business_type}
                      </span>
                      <span className="text-xs font-mono text-slate-600">{d.reference_number}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${st.badgeClass}`}>
                        {st.label}
                      </span>
                      {d.holder_name && d.holder_name !== d.customer_name && (
                        <span className="text-[11px] text-slate-500">({d.holder_name})</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      ₹{Number(d.amount).toLocaleString('en-IN')} ({d.frequency}) • Next Due:{' '}
                      <strong>{formatDisplayDate(d.due_date)}</strong>
                      {d.paid_upto_date ? ` • Paid Up To: ${formatDisplayDate(d.paid_upto_date)}` : ''}
                      {d.customer_village ? ` • ${d.customer_village}` : ''}
                    </div>
                    {pendingList.length > 0 && (
                      <div className="text-[11px] text-red-700 font-medium mt-0.5">
                        બાકી હપ્તા ({pendingList.length}): {pendingList.slice(0, 4).map((i) => i.label).join(', ')} — કુલ ₹
                        {Number(d.pendingTotalAmount || 0).toLocaleString('en-IN')}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setEditingPortfolio(d)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-[#0B2341] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setPayingPortfolio(d)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-medium cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t('markPaid')}
                    </button>
                    {d.customer_mobile && (
                      <button
                        type="button"
                        onClick={async () => {
                          const pendingSummary =
                            pendingList.length > 0
                              ? `બાકી હપ્તા (${pendingList.length}): ${pendingList.map((i) => i.label).join(', ')} — કુલ ₹${Number(
                                  d.pendingTotalAmount || d.amount
                                ).toLocaleString('en-IN')}`
                              : undefined;
                          const res = await buildWhatsAppLink({
                            mobile: d.customer_mobile!,
                            name: d.customer_name || '',
                            holder_name:
                              d.holder_name && d.holder_name !== d.customer_name
                                ? d.holder_name
                                : undefined,
                            business_type: d.business_type,
                            policy_no: d.reference_number,
                            amount:
                              d.pendingTotalAmount && d.pendingTotalAmount > 0
                                ? d.pendingTotalAmount
                                : d.amount,
                            due_date: d.due_date,
                            expiry_date: d.expiry_date || undefined,
                            pending_summary: pendingSummary,
                            language: lang,
                          });
                          window.open(res.whatsappUrl, '_blank', 'noopener,noreferrer');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366] text-white text-xs font-medium cursor-pointer"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5" />
                        {t('sendWhatsApp')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editingPortfolio && (
        <PortfolioFormModal
          customerId={editingPortfolio.customer_id}
          customerName={editingPortfolio.customer_name}
          initial={editingPortfolio}
          onClose={() => setEditingPortfolio(null)}
          onSaved={() => {
            setEditingPortfolio(null);
            loadDues();
          }}
        />
      )}

      {payingPortfolio && (
        <MarkPaidModal
          portfolio={payingPortfolio}
          onClose={() => setPayingPortfolio(null)}
          onPaid={() => {
            setPayingPortfolio(null);
            loadDues();
          }}
        />
      )}
    </div>
  );
}
