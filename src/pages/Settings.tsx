import React, { useEffect, useState } from 'react';
import { MessageSquare, Save, Volume2 } from 'lucide-react';
import { updateSettings } from '../api/settings';
import { listTemplates, updateTemplate } from '../api/templates';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import { playSingleTone } from '../utils/alarmAudio';
import { DEFAULT_PUBLIC_CONTACT, setCachedPublicContact } from '../utils/whatsapp';
import type { AppSettings, MessageTemplate } from '../types/domain';

export function SettingsPage({
  settings,
  onUpdated,
}: {
  settings: AppSettings | null;
  onUpdated: (next: AppSettings) => void;
}) {
  const { user } = useAuth();
  const { lang, setLang, t } = useI18n();
  const canEdit =
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    Boolean(user?.permissions?.can_edit_settings);
  const isSuperAdmin = user?.role === 'super_admin';

  const [form, setForm] = useState<AppSettings>({
    id: 'default',
    call_reminder_advance_days: 1,
    birthday_advance_days: 1,
    due_alert_days_lic: 30,
    due_alert_days_sip: 5,
    default_language: lang,
    alarm_tone: 'chime',
    ...DEFAULT_PUBLIC_CONTACT,
  });
  const [templates, setTemplates] = useState<MessageTemplate[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  useEffect(() => {
    listTemplates()
      .then((res) => setTemplates(res.templates))
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await updateSettings(form);
      onUpdated(res.settings);
      setCachedPublicContact(res.settings);
      setLang(res.settings.default_language);
      setMessage(t('settingsSaved'));
    } catch (err: any) {
      setError(err?.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleTemplateSave = async (tpl: MessageTemplate) => {
    await updateTemplate(tpl.id, {
      title: tpl.title,
      body_template: tpl.body_template,
      payment_steps: tpl.payment_steps,
    });
    setMessage(t('settingsSaved'));
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="bg-white rounded-2xl p-6 border border-[#E5DEC9] shadow-sm">
        <h2 className="text-lg font-bold text-[#0B2341] mb-4">{t('settingsTitle')}</h2>

        {!canEdit && (
          <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm">
            {t('settingsReadOnly')}
          </div>
        )}
        {message && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
            {message}
          </div>
        )}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#0B2341] mb-1">
              {t('languageLabel')}
            </label>
            <select
              value={form.default_language}
              disabled={!canEdit}
              onChange={(e) => setForm({ ...form, default_language: e.target.value as 'gu' | 'en' })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            >
              <option value="gu">ગુજરાતી (Gujarati)</option>
              <option value="en">English</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0B2341] mb-1">
              {t('callAdvanceDaysLabel')}
            </label>
            <input
              type="number"
              min={0}
              max={90}
              disabled={!canEdit}
              value={form.call_reminder_advance_days}
              onChange={(e) =>
                setForm({ ...form, call_reminder_advance_days: Number(e.target.value) })
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
            <p className="text-xs text-slate-500 mt-1">{t('callAdvanceHint')}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {t('birthdayAdvanceLabel')}
              </label>
              <input
                type="number"
                min={0}
                max={30}
                disabled={!canEdit}
                value={form.birthday_advance_days}
                onChange={(e) => setForm({ ...form, birthday_advance_days: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {t('licDueDaysLabel')}
              </label>
              <input
                type="number"
                min={0}
                max={180}
                disabled={!canEdit}
                value={form.due_alert_days_lic}
                onChange={(e) => setForm({ ...form, due_alert_days_lic: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {t('sipDueDaysLabel')}
              </label>
              <input
                type="number"
                min={0}
                max={60}
                disabled={!canEdit}
                value={form.due_alert_days_sip}
                onChange={(e) => setForm({ ...form, due_alert_days_sip: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0B2341] mb-1">
              {t('alarmToneLabel')}
            </label>
            <div className="flex gap-2">
              <select
                value={form.alarm_tone}
                disabled={!canEdit}
                onChange={(e) => setForm({ ...form, alarm_tone: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
              >
                <option value="chime">Classic Chime</option>
                <option value="bell">Soft Bell</option>
                <option value="urgent">Urgent Alert</option>
              </select>
              <button
                type="button"
                onClick={() => playSingleTone(form.alarm_tone)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#D4AF37] text-xs font-medium text-[#0B2341] hover:bg-[#FAF7F0] cursor-pointer"
              >
                <Volume2 className="w-4 h-4 text-[#B8923A]" />
                {t('testTone')}
              </button>
            </div>
          </div>

          {isSuperAdmin && (
            <div className="pt-4 border-t border-[#E5DEC9] space-y-3">
              <div>
                <h3 className="text-sm font-bold text-[#0B2341]">
                  Public Website & WhatsApp Contact Footer (Super Admin Only)
                </h3>
                <p className="text-xs text-slate-500">
                  આ વિગતો બધા WhatsApp મેસેજ અને મુખ્ય વેબસાઇટ ફૂટરમાં દેખાશે.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Contact By Website Label
                  </label>
                  <input
                    type="text"
                    value={form.public_website_label || ''}
                    onChange={(e) =>
                      setForm({ ...form, public_website_label: e.target.value })
                    }
                    placeholder="harvi.com"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Contact Name (WhatsApp Footer)
                  </label>
                  <input
                    type="text"
                    value={form.public_contact_name || ''}
                    onChange={(e) =>
                      setForm({ ...form, public_contact_name: e.target.value })
                    }
                    placeholder="Rajesh bhai LIC"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    WhatsApp / Mobile 1 (10 digits)
                  </label>
                  <input
                    type="text"
                    value={form.public_whatsapp_phone || ''}
                    onChange={(e) =>
                      setForm({ ...form, public_whatsapp_phone: e.target.value })
                    }
                    placeholder="9925630556"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Mobile 2 (10 digits)
                  </label>
                  <input
                    type="text"
                    value={form.public_whatsapp_phone_2 || ''}
                    onChange={(e) =>
                      setForm({ ...form, public_whatsapp_phone_2: e.target.value })
                    }
                    placeholder="7990965976"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Office Address (Website Footer)
                  </label>
                  <input
                    type="text"
                    value={form.office_address || ''}
                    onChange={(e) => setForm({ ...form, office_address: e.target.value })}
                    placeholder="મધુસુદન કોમ્પ્લેક્ષ, શોપ નં. ૨૦૯, બીજો માળ, જકાતનાકા પાસે, રડાર રોડ, ગોકુલનગર, જામનગર."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Google Map Location Link (Go to Location)
                  </label>
                  <input
                    type="url"
                    value={form.office_map_url || ''}
                    onChange={(e) => setForm({ ...form, office_map_url: e.target.value })}
                    placeholder="https://www.google.com/maps/search/?api=1&query=..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF7F0] border border-[#D4AF37]/40 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#0B2341]">
                    Web & App Development Category (Website Visibility)
                  </div>
                  <div className="text-[11px] text-slate-600">
                    ON રાખશો તો વેબસાઇટ પર Web & App Development કેટેગરી અને પ્રોડક્ટ્સ દેખાશે, OFF કરશો તો Hide થઈ જશે.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      show_web_app_category: !(form.show_web_app_category ?? true),
                    })
                  }
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                    form.show_web_app_category ?? true
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-300 text-slate-700'
                  }`}
                >
                  {form.show_web_app_category ?? true ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}

          {canEdit && (
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white text-sm font-medium disabled:opacity-60 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {t('saveSettings')}
            </button>
          )}
        </form>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-[#E5DEC9] shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-[#B8923A]" />
          <h3 className="text-lg font-bold text-[#0B2341]">{t('templatesTitle')}</h3>
        </div>

        <div className="space-y-4">
          {templates.map((tpl) => (
            <div key={tpl.id} className="p-4 rounded-xl bg-[#FAF7F0] border border-[#E5DEC9] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm text-[#0B2341]">
                  {tpl.business_type} ({tpl.language.toUpperCase()}) — {tpl.title}
                </span>
              </div>
              <textarea
                rows={4}
                disabled={!canEdit}
                value={tpl.body_template}
                onChange={(e) =>
                  setTemplates((prev) =>
                    prev.map((item) =>
                      item.id === tpl.id ? { ...item, body_template: e.target.value } : item
                    )
                  )
                }
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs"
              />
              {tpl.payment_steps !== null && tpl.payment_steps !== undefined && (
                <textarea
                  rows={3}
                  disabled={!canEdit}
                  placeholder="Payment Steps (4-10 steps)"
                  value={tpl.payment_steps || ''}
                  onChange={(e) =>
                    setTemplates((prev) =>
                      prev.map((item) =>
                        item.id === tpl.id ? { ...item, payment_steps: e.target.value } : item
                      )
                    )
                  }
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-xs"
                />
              )}
              {isSuperAdmin && (
            <div className="pt-4 border-t border-[#E5DEC9] space-y-3">
              <div>
                <h3 className="text-sm font-bold text-[#0B2341]">
                  Public Website & WhatsApp Contact Footer (Super Admin Only)
                </h3>
                <p className="text-xs text-slate-500">
                  આ વિગતો બધા WhatsApp મેસેજ અને મુખ્ય વેબસાઇટ ફૂટરમાં દેખાશે.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Contact By Website Label
                  </label>
                  <input
                    type="text"
                    value={form.public_website_label || ''}
                    onChange={(e) =>
                      setForm({ ...form, public_website_label: e.target.value })
                    }
                    placeholder="harvi.com"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Contact Name (WhatsApp Footer)
                  </label>
                  <input
                    type="text"
                    value={form.public_contact_name || ''}
                    onChange={(e) =>
                      setForm({ ...form, public_contact_name: e.target.value })
                    }
                    placeholder="Rajesh bhai LIC"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    WhatsApp / Mobile 1 (10 digits)
                  </label>
                  <input
                    type="text"
                    value={form.public_whatsapp_phone || ''}
                    onChange={(e) =>
                      setForm({ ...form, public_whatsapp_phone: e.target.value })
                    }
                    placeholder="9925630556"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Mobile 2 (10 digits)
                  </label>
                  <input
                    type="text"
                    value={form.public_whatsapp_phone_2 || ''}
                    onChange={(e) =>
                      setForm({ ...form, public_whatsapp_phone_2: e.target.value })
                    }
                    placeholder="7990965976"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Office Address (Website Footer)
                  </label>
                  <input
                    type="text"
                    value={form.office_address || ''}
                    onChange={(e) => setForm({ ...form, office_address: e.target.value })}
                    placeholder="મધુસુદન કોમ્પ્લેક્ષ, શોપ નં. ૨૦૯, બીજો માળ, જકાતનાકા પાસે, રડાર રોડ, ગોકુલનગર, જામનગર."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#0B2341] mb-1">
                    Google Map Location Link (Go to Location)
                  </label>
                  <input
                    type="url"
                    value={form.office_map_url || ''}
                    onChange={(e) => setForm({ ...form, office_map_url: e.target.value })}
                    placeholder="https://www.google.com/maps/search/?api=1&query=..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#FAF7F0] border border-[#D4AF37]/40 flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#0B2341]">
                    Web & App Development Category (Website Visibility)
                  </div>
                  <div className="text-[11px] text-slate-600">
                    ON રાખશો તો વેબસાઇટ પર Web & App Development કેટેગરી અને પ્રોડક્ટ્સ દેખાશે, OFF કરશો તો Hide થઈ જશે.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      show_web_app_category: !(form.show_web_app_category ?? true),
                    })
                  }
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer shrink-0 ${
                    form.show_web_app_category ?? true
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-300 text-slate-700'
                  }`}
                >
                  {form.show_web_app_category ?? true ? 'ON' : 'OFF'}
                </button>
              </div>
            </div>
          )}

          {canEdit && (
                <button
                  type="button"
                  onClick={() => handleTemplateSave(tpl)}
                  className="px-3 py-1.5 rounded-lg bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
                >
                  {t('save')}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
