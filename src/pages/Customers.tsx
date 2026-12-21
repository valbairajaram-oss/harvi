import { useCallback, useEffect, useState } from 'react';
import { Phone, Plus, Printer, Search, User } from 'lucide-react';
import { listCustomers, listFilterUsers, listVillages } from '../api/customers';
import { downloadTapalPdf } from '../api/tapal';
import { CustomerFormModal } from '../components/CustomerFormModal';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import type { Customer } from '../types/domain';

export function CustomersPage({
  initialQuery = '',
  onSelectCustomer,
}: {
  initialQuery?: string;
  onSelectCustomer: (customerId: string) => void;
}) {
  const { user } = useAuth();
  const { t } = useI18n();
  const [q, setQ] = useState(initialQuery);
  const [village, setVillage] = useState('');
  const [business, setBusiness] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [villages, setVillages] = useState<string[]>([]);
  const [users, setUsers] = useState<{ id: string; name: string; login_id: string }[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listCustomers({ q, village, business, owner_user_id: ownerId });
      setCustomers(res.customers);
    } finally {
      setLoading(false);
    }
  }, [q, village, business, ownerId]);

  useEffect(() => {
    listVillages()
      .then((res) => setVillages(res.villages))
      .catch(() => {});
    if (user?.role === 'super_admin' || user?.role === 'admin') {
      listFilterUsers()
        .then((res) => setUsers(res.users))
        .catch(() => {});
    }
  }, [user?.role]);

  useEffect(() => {
    const timer = window.setTimeout(load, 200);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-[#E5DEC9] shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#B8923A]"
            />
          </div>
          <button
            type="button"
            onClick={() => downloadTapalPdf({ source: 'customers', q, village })}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer shrink-0"
          >
            <Printer className="w-4 h-4" />
            ટપાલ PDF
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-sm font-medium cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            {t('addCustomer')}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <select
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-[#FAF7F0]"
          >
            <option value="">{t('allVillages')}</option>
            {villages.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <select
            value={business}
            onChange={(e) => setBusiness(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-[#FAF7F0]"
          >
            <option value="">{t('allBusinesses')}</option>
            <option value="LIC">LIC</option>
            <option value="Mutual Fund">Mutual Fund</option>
            <option value="Vehicle Insurance">Vehicle Insurance</option>
          </select>

          {(user?.role === 'super_admin' || user?.role === 'admin') && (
            <select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-[#FAF7F0]"
            >
              <option value="">{t('allUsers')}</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.login_id})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {loading ? (
        <div className="text-center text-sm text-slate-500 py-8">Loading...</div>
      ) : customers.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-[#E5DEC9] text-center text-sm text-slate-500">
          {t('noRecords')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {customers.map((c) => (
            <div
              key={c.id}
              onClick={() => onSelectCustomer(c.id)}
              className="bg-white rounded-2xl p-4 border border-[#E5DEC9] hover:border-[#B8923A] shadow-sm cursor-pointer transition flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#B8923A] shrink-0" />
                  <h3 className="font-bold text-sm text-[#0B2341] truncate">{c.name}</h3>
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  {c.mobile}
                  {c.village ? ` • ${c.village}` : ''}
                  {c.pan_number ? ` • PAN: ${c.pan_number}` : ''}
                  {c.aadhaar_number ? ` • Aadhaar: ${c.aadhaar_number}` : ''}
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {c.business_tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-md bg-[#FAF7F0] border border-[#D4AF37]/40 text-[11px] font-medium text-[#0B2341]"
                    >
                      {tag}
                    </span>
                  ))}
                  {Number(c.overdue_count || 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-red-50 border border-red-200 text-[11px] font-semibold text-red-700">
                      {c.overdue_count} Overdue
                    </span>
                  )}
                  {Number(c.due_soon_count || 0) > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                      {c.due_soon_count} Due Soon
                    </span>
                  )}
                </div>
              </div>

              <a
                href={`tel:${c.mobile}`}
                onClick={(e) => e.stopPropagation()}
                className="p-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 shrink-0"
                title={t('callNow')}
              >
                <Phone className="w-4 h-4" />
              </a>
            </div>
          ))}
        </div>
      )}

      {showAdd && (
        <CustomerFormModal
          onClose={() => setShowAdd(false)}
          onSaved={(created) => {
            setShowAdd(false);
            onSelectCustomer(created.id);
          }}
          onOpenExisting={(existing) => {
            setShowAdd(false);
            onSelectCustomer(existing.id);
          }}
        />
      )}
    </div>
  );
}
