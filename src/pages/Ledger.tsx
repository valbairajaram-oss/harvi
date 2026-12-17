import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Download,
  Edit3,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  createLedgerEntry,
  deleteLedgerEntry,
  downloadLedgerExcel,
  listLedger,
  updateLedgerEntry,
} from '../api/ledger';
import { useI18n } from '../i18n';
import { formatDisplayDate, toDateInput } from '../utils/dateHelpers';
import type { LedgerEntry, LedgerSummary } from '../types/domain';

const PRESET_CATEGORIES = [
  'ઓફિસ ખર્ચ (Office)',
  'ઘર ખર્ચ (Home)',
  'એજ્યુકેશન (Education)',
  'પેટ્રોલ / મુસાફરી (Travel)',
  'દવા / મેડિકલ (Medical)',
  'LIC / MF કમિશન આવક',
  'અન્ય આવક (Other Income)',
  'અન્ય ખર્ચ (Other Expense)',
];

export function LedgerPage() {
  const { lang, t } = useI18n();
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [entryType, setEntryType] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [summary, setSummary] = useState<LedgerSummary>({
    totalIncome: 0,
    totalExpense: 0,
    netBalance: 0,
    byCategory: [],
  });

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LedgerEntry | null>(null);
  const [formType, setFormType] = useState<'income' | 'expense'>('expense');
  const [formCat, setFormCat] = useState(PRESET_CATEGORIES[0]);
  const [customCat, setCustomCat] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formAmount, setFormAmount] = useState('');
  const [formMode, setFormMode] = useState<'Cash' | 'UPI' | 'Bank'>('Cash');
  const [formDate, setFormDate] = useState(() => toDateInput(new Date().toISOString()));
  const [formNotes, setFormNotes] = useState('');

  const load = useCallback(async () => {
    const res = await listLedger({ month, entry_type: entryType, category, q });
    setEntries(res.entries);
    setSummary(res.summary);
    setCategories(Array.from(new Set([...PRESET_CATEGORIES, ...res.categories])));
  }, [month, entryType, category, q]);

  useEffect(() => {
    const timer = window.setTimeout(load, 150);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openNew = (defaultType: 'income' | 'expense') => {
    setEditing(null);
    setFormType(defaultType);
    setFormCat(defaultType === 'income' ? 'LIC / MF કમિશન આવક' : 'ઓફિસ ખર્ચ (Office)');
    setCustomCat('');
    setFormTitle('');
    setFormAmount('');
    setFormMode('Cash');
    setFormDate(toDateInput(new Date().toISOString()));
    setFormNotes('');
    setModalOpen(true);
  };

  const openEdit = (item: LedgerEntry) => {
    setEditing(item);
    setFormType(item.entry_type);
    setFormCat(PRESET_CATEGORIES.includes(item.category) ? item.category : '__custom__');
    setCustomCat(PRESET_CATEGORIES.includes(item.category) ? '' : item.category);
    setFormTitle(item.title);
    setFormAmount(String(item.amount));
    setFormMode(item.payment_mode);
    setFormDate(toDateInput(item.entry_date));
    setFormNotes(item.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedCat = formCat === '__custom__' ? customCat.trim() : formCat;
    if (!resolvedCat) return;
    const payload = {
      entry_type: formType,
      category: resolvedCat,
      title: formTitle.trim(),
      amount: Number(formAmount || 0),
      payment_mode: formMode,
      entry_date: formDate,
      notes: formNotes.trim() || null,
    };
    if (editing) {
      await updateLedgerEntry(editing.id, payload);
    } else {
      await createLedgerEntry(payload);
    }
    setModalOpen(false);
    await load();
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <ArrowDownCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-emerald-700">
              ₹{summary.totalIncome.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-slate-600">
              {lang === 'gu' ? 'કુલ આવક (Income)' : 'Total Income'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-red-200 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-700 flex items-center justify-center">
            <ArrowUpCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-bold text-red-700">
              ₹{summary.totalExpense.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-slate-600">
              {lang === 'gu' ? 'કુલ જાવક / ખર્ચ (Expense)' : 'Total Expense'}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-[#D4AF37]/60 shadow-sm flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FAF7F0] text-[#0B2341] flex items-center justify-center">
            <Wallet className="w-5 h-5 text-[#B8923A]" />
          </div>
          <div>
            <div
              className={`text-xl font-bold ${
                summary.netBalance >= 0 ? 'text-[#0B2341]' : 'text-red-700'
              }`}
            >
              ₹{summary.netBalance.toLocaleString('en-IN')}
            </div>
            <div className="text-xs text-slate-600">
              {lang === 'gu' ? 'ચોખ્ખું બેલેન્સ (Net Balance)' : 'Net Balance'}
            </div>
          </div>
        </div>
      </div>

      {summary.byCategory.length > 0 && (
        <div className="bg-white rounded-2xl p-4 border border-[#E5DEC9] flex flex-wrap gap-2">
          {summary.byCategory.map((c) => (
            <span
              key={c.category}
              className="px-3 py-1 rounded-full bg-[#FAF7F0] border border-[#E5DEC9] text-xs text-[#0B2341]"
            >
              <strong>{c.category}:</strong>{' '}
              {c.income > 0 ? `+₹${c.income.toLocaleString('en-IN')} ` : ''}
              {c.expense > 0 ? `-₹${c.expense.toLocaleString('en-IN')}` : ''}
            </span>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl p-4 border border-[#E5DEC9] shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => openNew('expense')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {lang === 'gu' ? 'ખર્ચ ઉમેરો (Expense)' : 'Add Expense'}
            </button>
            <button
              type="button"
              onClick={() => openNew('income')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {lang === 'gu' ? 'આવક ઉમેરો (Income)' : 'Add Income'}
            </button>
          </div>
          <button
            type="button"
            onClick={() => downloadLedgerExcel({ month, entry_type: entryType, category, q })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-[#0B2341] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Excel
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-[#FAF7F0]"
          />
          <select
            value={entryType}
            onChange={(e) => setEntryType(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-[#FAF7F0]"
          >
            <option value="">આવક & જાવક (All)</option>
            <option value="expense">ફક્ત ખર્ચ (Expense)</option>
            <option value="income">ફક્ત આવક (Income)</option>
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-[#FAF7F0]"
          >
            <option value="">બધી કેટેગરી (All Categories)</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search title / notes..."
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="bg-white rounded-2xl p-6 border border-[#E5DEC9] text-center text-sm text-slate-500">
          {t('noRecords')}
        </div>
      ) : (
        <div className="space-y-2.5">
          {entries.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-xl p-4 border border-[#E5DEC9] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                      item.entry_type === 'income'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {item.entry_type === 'income' ? 'આવક' : 'જાવક'}
                  </span>
                  <span className="font-bold text-sm text-[#0B2341]">{item.title}</span>
                  <span className="px-2 py-0.5 rounded bg-[#FAF7F0] text-[11px] text-[#8C6D24]">
                    {item.category}
                  </span>
                </div>
                <div className="text-xs text-slate-600 mt-1">
                  {formatDisplayDate(item.entry_date)} • {item.payment_mode}
                  {item.notes ? ` • ${item.notes}` : ''}
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`text-base font-bold ${
                    item.entry_type === 'income' ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {item.entry_type === 'income' ? '+' : '-'}₹
                  {Number(item.amount).toLocaleString('en-IN')}
                </span>
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="p-1.5 rounded-lg border border-slate-200 text-[#0B2341] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteLedgerEntry(item.id);
                    load();
                  }}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5DEC9] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B2341] text-white">
              <div className="font-bold text-sm">
                {editing ? 'હિસાબ સુધારો' : formType === 'income' ? 'નવી આવક ઉમેરો' : 'નવો ખર્ચ ઉમેરો'}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="text-white/80 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as 'income' | 'expense')}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="expense">જાવક / ખર્ચ (Expense)</option>
                  <option value="income">આવક (Income)</option>
                </select>
                <input
                  type="date"
                  required
                  value={formDate}
                  onChange={(e) => setFormDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <select
                value={formCat}
                onChange={(e) => setFormCat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                {PRESET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__custom__">+ Custom Category</option>
              </select>

              {formCat === '__custom__' && (
                <input
                  type="text"
                  required
                  placeholder="નવી કેટેગરીનું નામ લખો"
                  value={customCat}
                  onChange={(e) => setCustomCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              )}

              <input
                type="text"
                required
                placeholder="વિગત (દા.ત. ઓફિસ લાઈટ બિલ / સ્કૂલ ફી)"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  required
                  placeholder="રકમ ₹"
                  value={formAmount}
                  onChange={(e) => setFormAmount(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <select
                  value={formMode}
                  onChange={(e) => setFormMode(e.target.value as 'Cash' | 'UPI' | 'Bank')}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="Cash">Cash (રોકડ)</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank">Bank</option>
                </select>
              </div>

              <textarea
                rows={2}
                placeholder="નોટ (optional)"
                value={formNotes}
                onChange={(e) => setFormNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs cursor-pointer"
                >
                  {t('cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
                >
                  {t('save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
