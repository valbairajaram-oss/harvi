import { BellRing, CheckCircle2, Clock, FileText, Phone } from 'lucide-react';
import { useI18n } from '../i18n';
import { formatDisplayDateTime } from '../utils/dateHelpers';
import type { Visit } from '../types/domain';

export function AlarmPopup({
  alarm,
  onConfirm,
  onGoToNote,
  onSnooze,
}: {
  alarm: Visit;
  onConfirm: () => void;
  onGoToNote: () => void;
  onSnooze: () => void;
}) {
  const { t } = useI18n();

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border-2 border-[#B8923A] shadow-2xl overflow-hidden animate-pulse-once">
        <div className="bg-[#0B2341] text-white px-5 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#B8923A] flex items-center justify-center animate-bounce">
            <BellRing className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-bold text-base">{t('alarmPopupTitle')}</h3>
            <p className="text-xs text-[#E5C76B]">
              {alarm.reminder_type || 'Call'} • {formatDisplayDateTime(alarm.reminder_at)}
            </p>
          </div>
        </div>

        <div className="p-5 space-y-3">
          <div className="bg-[#FAF7F0] rounded-xl p-3.5 border border-[#E5DEC9]">
            <div className="text-base font-bold text-[#0B2341]">{alarm.customer_name}</div>
            <div className="text-xs text-slate-600 mt-0.5">
              {alarm.customer_mobile}
              {alarm.customer_village ? ` • ${alarm.customer_village}` : ''}
            </div>
          </div>

          <div className="bg-amber-50/70 rounded-xl p-3.5 border border-amber-200 text-sm text-[#0B2341]">
            <div className="text-xs font-semibold text-[#8C6D24] mb-1">
              {alarm.followup_note || alarm.business_type}
            </div>
            <p className="whitespace-pre-wrap text-slate-700">{alarm.discussion_notes}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={onConfirm}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {t('okConfirm')}
            </button>
            <button
              type="button"
              onClick={onGoToNote}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-sm font-semibold cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#E5C76B]" />
              {t('goToNote')}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            {alarm.customer_mobile && (
              <a
                href={`tel:${alarm.customer_mobile}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0B2341] hover:underline"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                {t('callNow')}
              </a>
            )}
            <button
              type="button"
              onClick={onSnooze}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B2341] cursor-pointer ml-auto"
            >
              <Clock className="w-3.5 h-3.5" />
              {t('snooze15')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
