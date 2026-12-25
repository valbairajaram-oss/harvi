import React, { useState } from 'react';
import { X, AlertCircle } from 'lucide-react';
import { createCustomer, updateCustomer } from '../api/customers';
import { useI18n } from '../i18n';
import { toDateInput } from '../utils/dateHelpers';
import type { Customer } from '../types/domain';

const BUSINESS_OPTIONS = ['LIC', 'Mutual Fund', 'Vehicle Insurance'];

export function CustomerFormModal({
  initial,
  onClose,
  onSaved,
  onOpenExisting,
}: {
  initial?: Customer | null;
  onClose: () => void;
  onSaved: (customer: Customer) => void;
  onOpenExisting: (customer: Customer) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(initial?.name || '');
  const [mobile, setMobile] = useState(initial?.mobile || '');
  const [village, setVillage] = useState(initial?.village || '');
  const [address, setAddress] = useState(initial?.address || '');
  const [birthDate, setBirthDate] = useState(toDateInput(initial?.birth_date));
  const [anniversaryDate, setAnniversaryDate] = useState(toDateInput(initial?.anniversary_date));
  const [panNumber, setPanNumber] = useState(initial?.pan_number || '');
  const [aadhaarNumber, setAadhaarNumber] = useState(initial?.aadhaar_number || '');
  const [tags, setTags] = useState<string[]>(initial?.business_tags || ['LIC']);
  const [notes, setNotes] = useState(initial?.notes || '');
  const [error, setError] = useState('');
  const [duplicateCustomer, setDuplicateCustomer] = useState<Customer | null>(null);
  const [saving, setSaving] = useState(false);

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((tItem) => tItem !== tag) : [...prev, tag]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setDuplicateCustomer(null);
    setSaving(true);

    const payload: Partial<Customer> = {
      name,
      mobile,
      village: village || null,
      address: address || null,
      birth_date: birthDate || null,
      anniversary_date: anniversaryDate || null,
      pan_number: panNumber ? panNumber.toUpperCase() : null,
      aadhaar_number: aadhaarNumber ? aadhaarNumber.replace(/\D/g, '') : null,
      business_tags: tags.length > 0 ? tags : ['LIC'],
      notes: notes || null,
    };

    try {
      if (initial) {
        const res = await updateCustomer(initial.id, payload);
        onSaved(res.customer);
      } else {
        const res = await createCustomer(payload);
        if (res.duplicate) {
          setDuplicateCustomer(res.customer);
          return;
        }
        onSaved(res.customer);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-black/50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-[#E5DEC9] shadow-xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-bold text-base text-[#0B2341]">
            {initial ? t('editCustomer') : t('addCustomer')}
          </h3>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {duplicateCustomer && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-sm space-y-2">
              <div className="flex items-center gap-2 font-semibold text-amber-900">
                <AlertCircle className="w-4 h-4" />
                આ મોબાઈલ નંબર પહેલેથી છે: {duplicateCustomer.name} ({duplicateCustomer.mobile})
              </div>
              <button
                type="button"
                onClick={() => onOpenExisting(duplicateCustomer)}
                className="px-3 py-1.5 rounded-lg bg-[#0B2341] text-white text-xs font-medium cursor-pointer"
              >
                હાલના ગ્રાહકનું કેસ પેપર ખોલો
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {t('customerName')} *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {t('mobileNumber')} *
              </label>
              <input
                type="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="9876543210"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">{t('village')}</label>
              <input
                type="text"
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">{t('panNumber')}</label>
              <input
                type="text"
                value={panNumber}
                onChange={(e) => setPanNumber(e.target.value.toUpperCase())}
                placeholder="ABCDE1234F"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {t('aadhaarNumber')}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(e.target.value.replace(/[^\d\s]/g, ''))}
                placeholder="123456789012"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">{t('birthDate')}</label>
              <input
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#0B2341] mb-1">
                {t('anniversaryDate')}
              </label>
              <input
                type="date"
                value={anniversaryDate}
                onChange={(e) => setAnniversaryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-[#0B2341] mb-1.5">Business</div>
            <div className="flex flex-wrap gap-2">
              {BUSINESS_OPTIONS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => toggleTag(b)}
                  className={`px-3 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                    tags.includes(b)
                      ? 'bg-[#0B2341] text-white border-[#0B2341]'
                      : 'bg-slate-50 text-slate-600 border-slate-300'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0B2341] mb-1">
              પૂરું સરનામું (Full Address — ટપાલ પ્રિન્ટ માટે)
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="ઘર નંબર, સોસાયટી, રોડ, વિસ્તાર, શહેર, પિનકોડ..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#0B2341] mb-1">Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-600 cursor-pointer"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-[#0B2341] text-white text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              {t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
