import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  Cake,
  CheckCircle2,
  Edit3,
  Heart,
  MessageCircle,
  Phone,
  Trash2,
} from 'lucide-react';
import { deleteCustomer, getCustomerDetail } from '../api/customers';
import { updateVisitAction } from '../api/visits';
import { CustomerFormModal } from '../components/CustomerFormModal';
import { DocumentVault } from '../components/DocumentVault';
import { PortfolioTab } from '../components/PortfolioTab';
import { VisitForm } from '../components/VisitForm';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import { appendWhatsAppFooter } from '../utils/whatsapp';
import { formatDisplayDate, formatDisplayDateTime } from '../utils/dateHelpers';
import type { Customer, CustomerDocument, Portfolio, Visit } from '../types/domain';

type CaseTab = 'notes' | 'policies' | 'documents';

export function CasePaperPage({
  customerId,
  highlightVisitId,
  onBack,
  onAlarmUpdated,
}: {
  customerId: string;
  highlightVisitId?: string | null;
  onBack: () => void;
  onAlarmUpdated: () => void;
}) {
  const { user } = useAuth();
  const { t } = useI18n();
  const canDelete =
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    Boolean(user?.permissions?.can_delete);

  const [tab, setTab] = useState<CaseTab>('notes');
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [documents, setDocuments] = useState<CustomerDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCustomerDetail(customerId);
      setCustomer(res.customer);
      setVisits(res.visits);
      setPortfolios(res.portfolios);
      setDocuments(res.documents);
    } finally {
      setLoading(false);
    }
  }, [customerId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (highlightVisitId) {
      setTab('notes');
      const timer = window.setTimeout(() => {
        const el = document.getElementById(`visit-${highlightVisitId}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [highlightVisitId, visits.length]);

  if (loading && !customer) {
    return <div className="text-center text-sm text-slate-500 py-8">Loading...</div>;
  }

  if (!customer) {
    return (
      <div className="bg-white rounded-2xl p-6 text-center space-y-3">
        <p className="text-sm text-slate-500">{t('noRecords')}</p>
        <button type="button" onClick={onBack} className="text-sm font-medium text-[#0B2341] underline">
          {t('back')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0B2341] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        {t('back')}
      </button>

      <div className="bg-white rounded-2xl p-5 border border-[#E5DEC9] shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-[#0B2341]">{customer.name}</h2>
            <div className="text-sm text-slate-600 mt-0.5">
              {customer.mobile}
              {customer.village ? ` • ${customer.village}` : ''}
              {customer.pan_number ? ` • PAN: ${customer.pan_number}` : ''}
              {customer.aadhaar_number ? ` • Aadhaar: ${customer.aadhaar_number}` : ''}
            </div>
            <div className="flex flex-wrap gap-2 mt-2 text-xs text-slate-600">
              {customer.birth_date && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-pink-50 text-pink-700">
                  <Cake className="w-3.5 h-3.5" />
                  {formatDisplayDate(customer.birth_date)}
                </span>
              )}
              {customer.anniversary_date && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700">
                  <Heart className="w-3.5 h-3.5" />
                  {formatDisplayDate(customer.anniversary_date)}
                </span>
              )}
              {customer.business_tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-0.5 rounded-full bg-[#FAF7F0] border border-[#D4AF37]/40 text-[#0B2341] font-medium"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={`tel:${customer.mobile}`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium"
            >
              <Phone className="w-3.5 h-3.5" />
              {t('callNow')}
            </a>
            <a
              href={`https://wa.me/91${customer.mobile}?text=${encodeURIComponent(
                appendWhatsAppFooter(`નમસ્તે ${customer.name},`)
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#25D366] text-white text-xs font-medium"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {t('sendWhatsApp')}
            </a>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-[#0B2341] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={async () => {
                  if (window.confirm('Delete this customer and all records?')) {
                    await deleteCustomer(customer.id);
                    onBack();
                  }
                }}
                className="p-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#E5DEC9] shadow-sm overflow-hidden">
        <div className="flex border-b border-slate-200 overflow-x-auto">
          {(
            [
              ['notes', `${t('tabNotesHistory')} (${visits.length})`],
              ['policies', `${t('tabPolicies')} (${portfolios.length})`],
              ['documents', `${t('tabDocuments')} (${documents.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-3 text-sm font-medium border-b-2 whitespace-nowrap cursor-pointer ${
                tab === id
                  ? 'border-[#B8923A] text-[#0B2341] bg-[#FAF7F0]/60'
                  : 'border-transparent text-slate-500 hover:text-[#0B2341]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-5">
          {tab === 'notes' && (
            <div className="space-y-4">
              <VisitForm
                customerId={customer.id}
                onAdded={() => {
                  load();
                  onAlarmUpdated();
                }}
              />

              {visits.length === 0 ? (
                <div className="text-sm text-slate-500 py-6 text-center">{t('noRecords')}</div>
              ) : (
                <div className="space-y-3">
                  {visits.map((v) => {
                    const isHighlighted = highlightVisitId === v.id;
                    return (
                      <div
                        key={v.id}
                        id={`visit-${v.id}`}
                        className={`rounded-2xl p-4 border transition ${
                          isHighlighted
                            ? 'bg-amber-50 border-[#B8923A] ring-2 ring-[#B8923A]/40'
                            : 'bg-white border-[#E5DEC9]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 text-xs">
                            <span className="px-2 py-0.5 rounded-md bg-[#0B2341] text-white font-medium">
                              {v.business_type}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                              {v.interaction_type}
                            </span>
                            <span className="text-slate-500">{formatDisplayDateTime(v.visited_at)}</span>
                          </div>
                          {v.created_by_name && (
                            <span className="text-[11px] text-slate-400">by {v.created_by_name}</span>
                          )}
                        </div>

                        <p className="text-sm text-[#0B2341] whitespace-pre-wrap">{v.discussion_notes}</p>

                        {v.reminder_at && (
                          <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="inline-flex items-center gap-1.5 text-xs text-[#8C6D24] font-medium">
                              <BellRing className="w-3.5 h-3.5" />
                              {v.reminder_type || 'Call'}: {formatDisplayDateTime(v.reminder_at)}
                              {v.followup_note ? ` — ${v.followup_note}` : ''}
                            </div>
                            {v.followup_status === 'pending' ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateVisitAction(v.id, { action: 'complete_followup' });
                                  load();
                                  onAlarmUpdated();
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-medium cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {t('markDone')}
                              </button>
                            ) : (
                              <span className="text-xs text-emerald-700 font-medium">
                                ✓ {v.followup_status}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'policies' && (
            <PortfolioTab
              customer={customer}
              portfolios={portfolios}
              onChanged={() => {
                load();
                onAlarmUpdated();
              }}
            />
          )}

          {tab === 'documents' && (
            <DocumentVault customer={customer} documents={documents} onChanged={load} />
          )}
        </div>
      </div>

      {editing && (
        <CustomerFormModal
          initial={customer}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            load();
          }}
          onOpenExisting={() => setEditing(false)}
        />
      )}
    </div>
  );
}
