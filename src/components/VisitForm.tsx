import React, { useState } from 'react';
import { BellPlus } from 'lucide-react';
import { createVisit } from '../api/visits';
import { useI18n } from '../i18n';
import { addDaysToDateTimeLocal } from '../utils/dateHelpers';
import type { InteractionType, ReminderType, VisitBusinessType } from '../types/domain';

export function VisitForm({
  customerId,
  onAdded,
}: {
  customerId: string;
  onAdded: () => void;
}) {
  const { t } = useI18n();
  const [businessType, setBusinessType] = useState<VisitBusinessType>('LIC');
  const [interactionType, setInteractionType] = useState<InteractionType>('In-Person Visit');
  const [notes, setNotes] = useState('');
  const [hasReminder, setHasReminder] = useState(false);
  const [reminderAt, setReminderAt] = useState(() => addDaysToDateTimeLocal(1));
  const [reminderType, setReminderType] = useState<ReminderType>('Call');
  const [followupNote, setFollowupNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) return;
    setError('');
    setSaving(true);
    try {
      const formattedReminder =
        hasReminder && reminderAt ? `${reminderAt.replace('T', ' ')}:00` : null;
      await createVisit({
        customer_id: customerId,
        business_type: businessType,
        interaction_type: interactionType,
        discussion_notes: notes.trim(),
        reminder_at: formattedReminder,
        reminder_type: hasReminder ? reminderType : null,
        followup_note: hasReminder ? followupNote.trim() || null : null,
      });
      setNotes('');
      setFollowupNote('');
      setHasReminder(false);
      onAdded();
    } catch (err: any) {
      setError(err?.message || 'Failed to add note');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-[#FAF7F0] rounded-2xl p-4 border border-[#E5DEC9] space-y-3"
    >
      <div className="font-semibold text-sm text-[#0B2341]">{t('addVisitNote')}</div>

      {error && <div className="text-xs text-red-600">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <select
          value={businessType}
          onChange={(e) => setBusinessType(e.target.value as VisitBusinessType)}
          className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm"
        >
          <option value="LIC">LIC</option>
          <option value="Mutual Fund">Mutual Fund</option>
          <option value="Vehicle Insurance">Vehicle Insurance</option>
          <option value="General">General</option>
        </select>

        <select
          value={interactionType}
          onChange={(e) => setInteractionType(e.target.value as InteractionType)}
          className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm"
        >
          <option value="In-Person Visit">In-Person Visit (રૂબરૂ મુલાકાત)</option>
          <option value="Phone Call">Phone Call (ફોન કોલ)</option>
          <option value="WhatsApp">WhatsApp</option>
          <option value="Note">Note (નોંધ)</option>
        </select>
      </div>

      <textarea
        rows={3}
        required
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="આજે શું વાત થઈ તે અહીં ગુજરાતી અથવા ઈંગ્લિશમાં લખો..."
        className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-sm"
      />

      <div className="space-y-2">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0B2341] cursor-pointer">
          <input
            type="checkbox"
            checked={hasReminder}
            onChange={(e) => setHasReminder(e.target.checked)}
          />
          <BellPlus className="w-4 h-4 text-[#B8923A]" />
          {t('setReminder')}
        </label>

        {hasReminder && (
          <div className="bg-white rounded-xl p-3 border border-[#D4AF37]/40 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: '+1 Day', days: 1 },
                { label: '+7 Days', days: 7 },
                { label: '+10 Days', days: 10 },
                { label: '+1 Month', days: 30 },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setReminderAt(addDaysToDateTimeLocal(chip.days))}
                  className="px-2.5 py-1 rounded-lg bg-[#FAF7F0] border border-[#D4AF37]/40 text-xs font-medium text-[#0B2341] cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="datetime-local"
                required={hasReminder}
                value={reminderAt}
                onChange={(e) => setReminderAt(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              <select
                value={reminderType}
                onChange={(e) => setReminderType(e.target.value as ReminderType)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="Call">Call (ફોન કરવો)</option>
                <option value="Follow-Up">Follow-Up (ફોલોઅપ)</option>
                <option value="Remember">Remember (યાદ રાખવું)</option>
              </select>
            </div>

            <input
              type="text"
              value={followupNote}
              onChange={(e) => setFollowupNote(e.target.value)}
              placeholder="કોલ / યાદ રાખવાનું કારણ (દા.ત. પૈસાની વાત કરવી)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        )}
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
      >
        {t('save')}
      </button>
    </form>
  );
}
