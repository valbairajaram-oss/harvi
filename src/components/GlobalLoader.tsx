import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { subscribeApiLoading } from '../api/client';
import { useI18n } from '../i18n';

export function GlobalLoader() {
  const { t } = useI18n();
  const [count, setCount] = useState(0);

  useEffect(() => subscribeApiLoading(setCount), []);

  if (count === 0) return null;

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-[70] h-1 bg-[#0B2341]/20 overflow-hidden">
        <div className="h-full w-1/2 bg-[#D4AF37] animate-[pulse_0.9s_ease-in-out_infinite]" />
      </div>
      <div className="fixed bottom-4 right-4 z-[70] inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#0B2341] text-white text-xs font-medium shadow-lg border border-[#D4AF37]/50">
        <Loader2 className="w-3.5 h-3.5 text-[#E5C76B] animate-spin" />
        <span>{t('loadingText')}</span>
      </div>
    </>
  );
}
