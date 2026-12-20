import { NAVJIVAN_URL } from '../utils/whatsapp';

export function PoweredByFooter() {
  return (
    <footer className="w-full border-t border-[#E5DEC9] bg-white/80 py-3 px-4 text-center text-xs text-slate-600">
      Powered by{' '}
      <a
        href={NAVJIVAN_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-[#0B2341] hover:text-[#B8923A] underline underline-offset-2 transition"
      >
        Navjivan Infotech
      </a>
    </footer>
  );
}
