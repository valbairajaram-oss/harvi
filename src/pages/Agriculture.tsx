import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Plus,
  Sprout,
  Trash2,
  X,
} from 'lucide-react';
import {
  createFarmEntry,
  createFarmSeason,
  deleteFarmEntry,
  deleteFarmSeason,
  getSeasonLedger,
  listFarmSeasons,
  updateFarmSeason,
} from '../api/agriculture';
import { useI18n } from '../i18n';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { appendWhatsAppFooter } from '../utils/whatsapp';
import { formatDisplayDate, toDateInput } from '../utils/dateHelpers';
import type { FarmEntry, FarmSeason, FarmSeasonSummary } from '../types/domain';

const FARM_CATEGORIES: Record<'expense' | 'income' | 'upad', string[]> = {
  expense: ['બિયારણ', 'ખાતર', 'દવા', 'ખેડ / ટ્રેક્ટર', 'મજૂરી', 'પાણી / લાઈટ', 'અન્ય ખર્ચ'],
  income: ['પાક વેચાણ (યાર્ડ)', 'ઘરેલુ વેચાણ', 'અન્ય ખેતી આવક'],
  upad: ['રોકડ ઉપાડ (Cash Upad)', 'UPI / બેંક ઉપાડ', 'અનાજ / વસ્તુ ઉપાડ'],
};

export function AgriculturePage() {
  const { t } = useI18n();
  const [seasons, setSeasons] = useState<FarmSeason[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [seasonDetail, setSeasonDetail] = useState<{
    season: FarmSeason;
    entries: FarmEntry[];
    summary: FarmSeasonSummary;
  } | null>(null);

  const [seasonModalOpen, setSeasonModalOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState<FarmSeason | null>(null);
  const [seasonName, setSeasonName] = useState('');
  const [farmName, setFarmName] = useState('');
  const [cropName, setCropName] = useState('');
  const [bhagiyaName, setBhagiyaName] = useState('');
  const [bhagiyaMobile, setBhagiyaMobile] = useState('');
  const [sharePct, setSharePct] = useState('25');
  const [seasonStatus, setSeasonStatus] = useState<'active' | 'settled'>('active');

  const [entryModalType, setEntryModalType] = useState<'expense' | 'income' | 'upad' | null>(null);
  const [entryCat, setEntryCat] = useState('');
  const [paidBy, setPaidBy] = useState<'owner' | 'bhagiya' | 'shared'>('owner');
  const [qtyNote, setQtyNote] = useState('');
  const [entryAmt, setEntryAmt] = useState('');
  const [entryDate, setEntryDate] = useState(() => toDateInput(new Date().toISOString()));
  const [entryNotes, setEntryNotes] = useState('');

  const loadSeasons = useCallback(async () => {
    const res = await listFarmSeasons();
    setSeasons(res.seasons);
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    const res = await getSeasonLedger(id);
    setSeasonDetail(res);
  }, []);

  useEffect(() => {
    loadSeasons();
  }, [loadSeasons]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const openNewSeason = () => {
    setEditingSeason(null);
    setSeasonName('');
    setFarmName('');
    setCropName('');
    setBhagiyaName('');
    setBhagiyaMobile('');
    setSharePct('25');
    setSeasonStatus('active');
    setSeasonModalOpen(true);
  };

  const openEditSeason = (s: FarmSeason) => {
    setEditingSeason(s);
    setSeasonName(s.season_name);
    setFarmName(s.farm_name);
    setCropName(s.crop_name || '');
    setBhagiyaName(s.bhagiya_name);
    setBhagiyaMobile(s.bhagiya_mobile || '');
    setSharePct(String(s.bhagiya_share_percent));
    setSeasonStatus(s.status);
    setSeasonModalOpen(true);
  };

  const saveSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      season_name: seasonName,
      farm_name: farmName,
      crop_name: cropName || null,
      bhagiya_name: bhagiyaName,
      bhagiya_mobile: bhagiyaMobile || null,
      bhagiya_share_percent: Number(sharePct || 25),
      status: seasonStatus,
    };
    if (editingSeason) {
      await updateFarmSeason(editingSeason.id, payload);
      if (selectedId === editingSeason.id) await loadDetail(editingSeason.id);
    } else {
      await createFarmSeason(payload);
    }
    setSeasonModalOpen(false);
    await loadSeasons();
  };

  const openEntryModal = (type: 'expense' | 'income' | 'upad') => {
    setEntryModalType(type);
    setEntryCat(FARM_CATEGORIES[type][0]);
    setPaidBy('owner');
    setQtyNote('');
    setEntryAmt('');
    setEntryDate(toDateInput(new Date().toISOString()));
    setEntryNotes('');
  };

  const saveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !entryModalType) return;
    await createFarmEntry({
      season_id: selectedId,
      entry_type: entryModalType,
      category: entryCat,
      paid_by: entryModalType === 'expense' ? paidBy : 'owner',
      quantity_note: qtyNote || null,
      amount: Number(entryAmt || 0),
      entry_date: entryDate,
      notes: entryNotes || null,
    });
    setEntryModalType(null);
    await loadDetail(selectedId);
    await loadSeasons();
  };

  const sendWhatsAppHisab = () => {
    if (!seasonDetail?.season.bhagiya_mobile) return;
    const { season, summary } = seasonDetail;
    const bal = summary.finalBalancePayableToBhagiya;
    const balLabel =
      bal >= 0
        ? `ભાગીયાને આપવાના બાકી: ₹${bal.toLocaleString('en-IN')}`
        : `ભાગીયા પાસેથી લેવાના (વધુ ઉપાડ): ₹${Math.abs(bal).toLocaleString('en-IN')}`;
    const text = appendWhatsAppFooter(
      `નમસ્તે ${season.bhagiya_name},\n🌾 ${season.farm_name} (${season.season_name}${
        season.crop_name ? ` - ${season.crop_name}` : ''
      }) નો હિસાબ:\n\n• કુલ પાક આવક: ₹${summary.totalIncome.toLocaleString('en-IN')}\n• કુલ ખેતી ખર્ચ: ₹${summary.totalExpense.toLocaleString('en-IN')}\n• ચોખ્ખો નફો: ₹${summary.netProfit.toLocaleString('en-IN')}\n• તમારો ભાગ (${season.bhagiya_share_percent}%): ₹${summary.bhagiyaShareAmount.toLocaleString('en-IN')}\n• તમે ભરેલ ખર્ચ: ₹${summary.bhagiyaPaidExpense.toLocaleString('en-IN')}\n• કુલ ઉપાડ: ₹${summary.totalUpad.toLocaleString('en-IN')}\n\n📌 ${balLabel}`
    );
    window.open(
      `https://wa.me/91${season.bhagiya_mobile}?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  if (selectedId && seasonDetail) {
    const { season, entries, summary } = seasonDetail;
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => {
            setSelectedId(null);
            setSeasonDetail(null);
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0B2341] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('back')}
        </button>

        <div className="bg-white rounded-2xl p-5 border border-[#E5DEC9] shadow-sm space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#0B2341]">
                {season.farm_name} — {season.season_name}
                {season.crop_name ? ` (${season.crop_name})` : ''}
              </h2>
              <p className="text-xs text-slate-600">
                ભાગીયા: <strong>{season.bhagiya_name}</strong> ({season.bhagiya_share_percent}% ભાગ)
                {season.bhagiya_mobile ? ` • ${season.bhagiya_mobile}` : ''}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {season.bhagiya_mobile && (
                <button
                  type="button"
                  onClick={sendWhatsAppHisab}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#25D366] text-white text-xs font-medium cursor-pointer"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                  WhatsApp હિસાબ
                </button>
              )}
              <button
                type="button"
                onClick={() => openEditSeason(season)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-medium cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800">
              <div className="text-[11px]">પાક આવક</div>
              <div className="font-bold text-sm">₹{summary.totalIncome.toLocaleString('en-IN')}</div>
            </div>
            <div className="p-3 rounded-xl bg-red-50 text-red-800">
              <div className="text-[11px]">ખેતી ખર્ચ</div>
              <div className="font-bold text-sm">₹{summary.totalExpense.toLocaleString('en-IN')}</div>
            </div>
            <div className="p-3 rounded-xl bg-blue-50 text-[#0B2341]">
              <div className="text-[11px]">ચોખ્ખો નફો</div>
              <div className="font-bold text-sm">₹{summary.netProfit.toLocaleString('en-IN')}</div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 text-[#8C6D24]">
              <div className="text-[11px]">ભાગીયા ભાગ ({season.bhagiya_share_percent}%)</div>
              <div className="font-bold text-sm">
                ₹{summary.bhagiyaShareAmount.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-orange-50 text-orange-800">
              <div className="text-[11px]">કુલ ઉપાડ (Upad)</div>
              <div className="font-bold text-sm">₹{summary.totalUpad.toLocaleString('en-IN')}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#0B2341] text-white">
              <div className="text-[11px] text-[#E5C76B]">
                {summary.finalBalancePayableToBhagiya >= 0 ? 'આપવાના બાકી' : 'લેવાના બાકી'}
              </div>
              <div className="font-bold text-sm">
                ₹{Math.abs(summary.finalBalancePayableToBhagiya).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => openEntryModal('expense')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            ખેતી ખર્ચ ઉમેરો
          </button>
          <button
            type="button"
            onClick={() => openEntryModal('income')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            પાક આવક ઉમેરો
          </button>
          <button
            type="button"
            onClick={() => openEntryModal('upad')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#B8923A] text-white text-xs font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            ભાગીયા ઉપાડ ઉમેરો
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 border border-[#E5DEC9] text-center text-sm text-slate-500">
            {t('noRecords')}
          </div>
        ) : (
          <div className="space-y-2">
            {entries.map((e) => (
              <div
                key={e.id}
                className="bg-white rounded-xl p-3.5 border border-[#E5DEC9] flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                        e.entry_type === 'income'
                          ? 'bg-emerald-50 text-emerald-700'
                          : e.entry_type === 'upad'
                            ? 'bg-amber-100 text-[#8C6D24]'
                            : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {e.entry_type === 'income'
                        ? 'પાક આવક'
                        : e.entry_type === 'upad'
                          ? 'ભાગીયા ઉપાડ'
                          : 'ખેતી ખર્ચ'}
                    </span>
                    <span className="font-bold text-sm text-[#0B2341]">{e.category}</span>
                    {e.entry_type === 'expense' && (
                      <span className="text-[11px] text-slate-500">({e.paid_by})</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    {formatDisplayDate(e.entry_date)}
                    {e.quantity_note ? ` • ${e.quantity_note}` : ''}
                    {e.notes ? ` • ${e.notes}` : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <strong className="text-sm text-[#0B2341]">
                    ₹{Number(e.amount).toLocaleString('en-IN')}
                  </strong>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteFarmEntry(e.id);
                      await loadDetail(selectedId);
                      await loadSeasons();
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

        {entryModalType && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5DEC9] shadow-xl overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B2341] text-white">
                <div className="font-bold text-sm">
                  {entryModalType === 'income'
                    ? 'પાક આવક ઉમેરો'
                    : entryModalType === 'upad'
                      ? 'ભાગીયા ઉપાડ ઉમેરો'
                      : 'ખેતી ખર્ચ ઉમેરો'}
                </div>
                <button
                  type="button"
                  onClick={() => setEntryModalType(null)}
                  className="text-white/80 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={saveEntry} className="p-5 space-y-3 text-sm">
                <select
                  value={entryCat}
                  onChange={(e) => setEntryCat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  {FARM_CATEGORIES[entryModalType].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    placeholder="રકમ ₹ *"
                    value={entryAmt}
                    onChange={(e) => setEntryAmt(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="date"
                    required
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>

                {entryModalType === 'expense' && (
                  <select
                    value={paidBy}
                    onChange={(e) => setPaidBy(e.target.value as 'owner' | 'bhagiya' | 'shared')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="owner">ખર્ચ ભર્યો: માલિક (Owner)</option>
                    <option value="bhagiya">ખર્ચ ભર્યો: ભાગીયો (Bhagiya)</option>
                    <option value="shared">ખર્ચ ભર્યો: Shared</option>
                  </select>
                )}

                <input
                  type="text"
                  placeholder="વજન / ભાવ વિગત (દા.ત. 40 મણ × ₹1,450)"
                  value={qtyNote}
                  onChange={(e) => setQtyNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />

                <textarea
                  rows={2}
                  placeholder="નોટ (optional)"
                  value={entryNotes}
                  onChange={(e) => setEntryNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEntryModalType(null)}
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

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 border border-[#E5DEC9] shadow-sm flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sprout className="w-5 h-5 text-emerald-700" />
          <h2 className="text-lg font-bold text-[#0B2341]">{t('navAgriculture')}</h2>
        </div>
        <button
          type="button"
          onClick={openNewSeason}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          નવી સીઝન / ભાગીયા
        </button>
      </div>

      {seasons.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 border border-[#E5DEC9] text-center text-sm text-slate-500">
          {t('noRecords')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {seasons.map((s) => (
            <div
              key={s.id}
              onClick={() => setSelectedId(s.id)}
              className="bg-white rounded-2xl p-4 border border-[#E5DEC9] hover:border-[#B8923A] shadow-sm cursor-pointer space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold text-base text-[#0B2341]">
                    {s.farm_name} • {s.season_name}
                  </h3>
                  <div className="text-xs text-slate-600">
                    {s.crop_name ? `${s.crop_name} • ` : ''}ભાગીયા: <strong>{s.bhagiya_name}</strong> (
                    {s.bhagiya_share_percent}%)
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                      s.status === 'settled'
                        ? 'bg-slate-100 text-slate-600'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {s.status === 'settled' ? 'પૂર્ણ' : 'ચાલુ'}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openEditSeason(s);
                    }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B2341]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (window.confirm('Delete this season and all its entries?')) {
                        await deleteFarmSeason(s.id);
                        loadSeasons();
                      }
                    }}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {s.summary && (
                <div className="grid grid-cols-3 gap-2 text-xs bg-[#FAF7F0] p-2.5 rounded-xl border border-[#E5DEC9]">
                  <div>
                    <div className="text-slate-500">આવક / ખર્ચ</div>
                    <strong>
                      ₹{s.summary.totalIncome.toLocaleString('en-IN')} / ₹
                      {s.summary.totalExpense.toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div>
                    <div className="text-slate-500">કુલ ઉપાડ</div>
                    <strong>₹{s.summary.totalUpad.toLocaleString('en-IN')}</strong>
                  </div>
                  <div>
                    <div className="text-slate-500">
                      {s.summary.finalBalancePayableToBhagiya >= 0 ? 'આપવાના બાકી' : 'લેવાના બાકી'}
                    </div>
                    <strong className="text-[#0B2341]">
                      ₹{Math.abs(s.summary.finalBalancePayableToBhagiya).toLocaleString('en-IN')}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {seasonModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#E5DEC9] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B2341] text-white">
              <div className="font-bold text-sm">
                {editingSeason ? 'સીઝન વિગત સુધારો' : 'નવી ખેતી સીઝન & ભાગીયા'}
              </div>
              <button type="button" onClick={() => setSeasonModalOpen(false)} className="text-white/80 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveSeason} className="p-5 space-y-3 text-sm">
              <input
                type="text"
                required
                placeholder="સીઝન / વર્ષ (દા.ત. ચોમાસુ 2026) *"
                value={seasonName}
                onChange={(e) => setSeasonName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="ખેતરનું નામ (દા.ત. વાડી) *"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="text"
                  placeholder="પાક (દા.ત. કપાસ / મગફળી)"
                  value={cropName}
                  onChange={(e) => setCropName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  placeholder="ભાગીયાનું નામ *"
                  value={bhagiyaName}
                  onChange={(e) => setBhagiyaName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="tel"
                  placeholder="ભાગીયા મોબાઈલ"
                  value={bhagiyaMobile}
                  onChange={(e) => setBhagiyaMobile(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">ભાગીયાનો હિસ્સો (%)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={sharePct}
                    onChange={(e) => setSharePct(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">સ્થિતિ</label>
                  <select
                    value={seasonStatus}
                    onChange={(e) => setSeasonStatus(e.target.value as 'active' | 'settled')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  >
                    <option value="active">ચાલુ (Active)</option>
                    <option value="settled">પૂર્ણ / હિસાબ ક્લિયર (Settled)</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSeasonModalOpen(false)}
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
