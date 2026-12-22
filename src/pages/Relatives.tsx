import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  createRelative,
  deleteRelative,
  downloadRelativesExcel,
  listRelatives,
  resetAllInvited,
  updateRelative,
} from '../api/relatives';
import { appendWhatsAppFooter } from '../utils/whatsapp';
import { WhatsAppIcon } from '../components/WhatsAppIcon';
import { downloadTapalPdf } from '../api/tapal';
import { useI18n } from '../i18n';
import type { RelativeItem, RelativesTotals } from '../types/domain';

const RELATIONS = ['મોસાળ', 'કાકા-બાપા', 'સાસરી', 'ફઈ-ફુઆ', 'મામા-માસી', 'મિત્રો', 'ગામના', 'અન્ય'];
const INVITE_MODES = ['કંકોત્રી રૂબરૂ', 'પોસ્ટ / કુરિયર', 'WhatsApp Only', 'Both'];

export function RelativesPage() {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [village, setVillage] = useState('');
  const [relation, setRelation] = useState('');
  const [invited, setInvited] = useState('');

  const [relatives, setRelatives] = useState<RelativeItem[]>([]);
  const [villages, setVillages] = useState<string[]>([]);
  const [totals, setTotals] = useState<RelativesTotals>({
    totalFamilies: 0,
    totalPersons: 0,
    invitedCount: 0,
    pendingCount: 0,
  });

  const [inviteMessage, setInviteMessage] = useState(
    'નમસ્તે {name},\nઅમારા શુભ પ્રસંગે સહપરિવાર પધારવા ભાવભર્યું આમંત્રણ છે! 🙏'
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RelativeItem | null>(null);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [formRelation, setFormRelation] = useState(RELATIONS[0]);
  const [formVillage, setFormVillage] = useState('');
  const [address, setAddress] = useState('');
  const [members, setMembers] = useState('2');
  const [inviteMode, setInviteMode] = useState(INVITE_MODES[0]);
  const [groupTag, setGroupTag] = useState('Regular');
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    const res = await listRelatives({ q, village, relation, invited });
    setRelatives(res.relatives);
    setVillages(res.villages);
    setTotals(res.totals);
  }, [q, village, relation, invited]);

  useEffect(() => {
    const timer = window.setTimeout(load, 150);
    return () => window.clearTimeout(timer);
  }, [load]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setMobile('');
    setFormRelation(RELATIONS[0]);
    setFormVillage('');
    setAddress('');
    setMembers('2');
    setInviteMode(INVITE_MODES[0]);
    setGroupTag('Regular');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (r: RelativeItem) => {
    setEditing(r);
    setName(r.name);
    setMobile(r.mobile || '');
    setFormRelation(r.relation);
    setFormVillage(r.village || '');
    setAddress(r.address || '');
    setMembers(String(r.family_members_count || 1));
    setInviteMode(r.invite_mode || INVITE_MODES[0]);
    setGroupTag(r.group_tag || 'Regular');
    setNotes(r.notes || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      mobile: mobile || null,
      relation: formRelation,
      village: formVillage || null,
      address: address || null,
      family_members_count: Number(members || 1),
      invite_mode: inviteMode,
      group_tag: groupTag,
      notes: notes || null,
    };
    if (editing) {
      await updateRelative(editing.id, payload);
    } else {
      await createRelative(payload);
    }
    setModalOpen(false);
    await load();
  };

  const sendKankotriWhatsApp = (r: RelativeItem) => {
    if (!r.mobile) return;
    const msg = appendWhatsAppFooter(inviteMessage.split('{name}').join(r.name));
    window.open(
      `https://wa.me/91${r.mobile}?text=${encodeURIComponent(msg)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-[#E5DEC9]">
          <div className="text-xl font-bold text-[#0B2341]">{totals.totalFamilies}</div>
          <div className="text-xs text-slate-600">કુલ પરિવારો (Families)</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-[#E5DEC9]">
          <div className="text-xl font-bold text-[#8C6D24]">{totals.totalPersons}</div>
          <div className="text-xs text-slate-600">કુલ સભ્યો (Total Persons)</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-emerald-200">
          <div className="text-xl font-bold text-emerald-700">{totals.invitedCount}</div>
          <div className="text-xs text-slate-600">કંકોત્રી મોકલાઈ (Sent)</div>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-amber-200">
          <div className="text-xl font-bold text-amber-700">{totals.pendingCount}</div>
          <div className="text-xs text-slate-600">બાકી (Pending)</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-4 border border-[#E5DEC9] shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-[#B8923A]" />
            <h2 className="text-base font-bold text-[#0B2341]">{t('navRelatives')}</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              નવું નામ ઉમેરો
            </button>
            <button
              type="button"
              onClick={() => downloadRelativesExcel({ q, village, relation, invited })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium text-[#0B2341] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Excel લિસ્ટ
            </button>
            <button
              type="button"
              onClick={() => downloadTapalPdf({ source: 'relatives', q, village })}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              ટપાલ PDF પ્રિન્ટ
            </button>
            <button
              type="button"
              onClick={async () => {
                if (window.confirm('નવા પ્રસંગ માટે બધાની કંકોત્રી સ્થિતિ Pending (Reset) કરવી છે?')) {
                  await resetAllInvited();
                  load();
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Event
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="નામ, મોબાઈલ, ગામ, સરનામું શોધો..."
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs"
          />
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
            value={relation}
            onChange={(e) => setRelation(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-[#FAF7F0]"
          >
            <option value="">બધા સંબંધ (All Relations)</option>
            {RELATIONS.map((rel) => (
              <option key={rel} value={rel}>
                {rel}
              </option>
            ))}
          </select>
          <select
            value={invited}
            onChange={(e) => setInvited(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-300 text-xs bg-[#FAF7F0]"
          >
            <option value="">બધા (Sent & Pending)</option>
            <option value="no">બાકી (Pending)</option>
            <option value="yes">મોકલી (Sent)</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-600 mb-1">
            WhatsApp કંકોત્રી મેસેજ ટેમ્પલેટ (<code>{'{name}'}</code> થી નામ આવશે):
          </label>
          <textarea
            rows={2}
            value={inviteMessage}
            onChange={(e) => setInviteMessage(e.target.value)}
            className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-[#FAF7F0] text-xs"
          />
        </div>
      </div>

      {relatives.length === 0 ? (
        <div className="bg-white rounded-2xl p-6 border border-[#E5DEC9] text-center text-sm text-slate-500">
          {t('noRecords')}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {relatives.map((r) => (
            <div
              key={r.id}
              className={`bg-white rounded-2xl p-4 border shadow-sm space-y-2 ${
                r.is_invited ? 'border-emerald-300 bg-emerald-50/20' : 'border-[#E5DEC9]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#0B2341]">{r.name}</span>
                    <span className="px-2 py-0.5 rounded bg-[#FAF7F0] border border-[#D4AF37]/40 text-[11px] text-[#8C6D24]">
                      {r.relation}
                    </span>
                    {r.group_tag === 'VIP' && (
                      <span className="px-2 py-0.5 rounded bg-[#0B2341] text-[#E5C76B] text-[10px] font-bold">
                        VIP
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {r.mobile || 'No Mobile'}
                    {r.village ? ` • ${r.village}` : ''} • {r.family_members_count} સભ્યો •{' '}
                    {r.invite_mode}
                  </div>
                  {r.address && <div className="text-xs text-slate-500 mt-0.5">{r.address}</div>}
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await updateRelative(r.id, { is_invited: !r.is_invited });
                    load();
                  }}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer shrink-0 ${
                    r.is_invited
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {r.is_invited ? 'મોકલી' : 'બાકી'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-100">
                {r.mobile && (
                  <button
                    type="button"
                    onClick={() => sendKankotriWhatsApp(r)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#25D366] text-white text-xs font-medium cursor-pointer"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5" />
                    WhatsApp કંકોત્રી
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openEdit(r)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs text-[#0B2341] cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteRelative(r.id);
                    load();
                  }}
                  className="ml-auto p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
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
          <div className="w-full max-w-lg bg-white rounded-2xl border border-[#E5DEC9] shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 bg-[#0B2341] text-white">
              <div className="font-bold text-sm">
                {editing ? 'સગા-સંબંધી વિગત સુધારો' : 'નવું સગા-સંબંધી નામ ઉમેરો'}
              </div>
              <button type="button" onClick={() => setModalOpen(false)} className="text-white/80 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  placeholder="પૂરું નામ *"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="tel"
                  placeholder="મોબાઈલ નંબર"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <select
                  value={formRelation}
                  onChange={(e) => setFormRelation(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  {RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="ગામ / શહેર"
                  value={formVillage}
                  onChange={(e) => setFormVillage(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
                <input
                  type="number"
                  min={1}
                  placeholder="સભ્યોની સંખ્યા"
                  value={members}
                  onChange={(e) => setMembers(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select
                  value={inviteMode}
                  onChange={(e) => setInviteMode(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  {INVITE_MODES.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <select
                  value={groupTag}
                  onChange={(e) => setGroupTag(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                >
                  <option value="Regular">Regular</option>
                  <option value="VIP">VIP</option>
                </select>
              </div>

              <textarea
                rows={2}
                placeholder="પૂરું સરનામું (કંકોત્રી પોસ્ટ / રૂબરૂ માટે)"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />

              <input
                type="text"
                placeholder="નોટ (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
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
