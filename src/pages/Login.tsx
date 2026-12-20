import React, { useState } from 'react';
import { Lock, User, Globe } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useI18n } from '../i18n';
import { PoweredByFooter } from '../components/PoweredByFooter';

export function LoginPage() {
  const { login } = useAuth();
  const { lang, setLang, t } = useI18n();
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(loginId.trim(), password);
    } catch (err: any) {
      setError(err?.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F0]">
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-[#E5DEC9] p-6 sm:p-8">
        <div className="flex justify-end mb-2">
          <button
            type="button"
            onClick={() => setLang(lang === 'gu' ? 'en' : 'gu')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#FAF7F0] text-[#0B2341] border border-[#D4AF37]/40 hover:bg-[#F3ECD8]"
          >
            <Globe className="w-3.5 h-3.5 text-[#B8923A]" />
            {lang === 'gu' ? 'English' : 'ગુજરાતી'}
          </button>
        </div>

        <div className="flex flex-col items-center text-center mb-6">
          <img
            src="/logo.jpg"
            alt="HARVI Investment and Insurance"
            className="w-24 h-24 rounded-2xl object-cover shadow-sm border border-[#D4AF37]/40 mb-3"
          />
          <h1 className="text-2xl font-bold tracking-wide text-[#0B2341]">{t('brandTitle')}</h1>
          <p className="text-xs font-medium text-[#8C6D24] uppercase tracking-wider mt-0.5">
            {t('brandSubtitle')}
          </p>
        </div>

        <h2 className="text-lg font-semibold text-[#0B2341] mb-1">{t('loginTitle')}</h2>
        <p className="text-sm text-slate-500 mb-5">{t('loginSubtitle')}</p>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#0B2341] mb-1.5">
              {t('loginIdLabel')}
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={loginId}
                onChange={(e) => setLoginId(e.target.value)}
                placeholder="admin@harvi.in / 9876543210"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#B8923A] text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[#0B2341] mb-1.5">
              {t('passwordLabel')}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#B8923A] text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-xl bg-[#0B2341] hover:bg-[#14355E] text-white font-medium text-sm transition disabled:opacity-60 cursor-pointer"
          >
            {submitting ? t('loggingIn') : t('loginButton')}
          </button>
        </form>
        </div>
      </div>
      <PoweredByFooter />
    </div>
  );
}
