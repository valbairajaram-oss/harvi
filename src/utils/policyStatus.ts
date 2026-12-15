import type { PolicyStatus } from '../types/domain';

export function getStatusMeta(status?: PolicyStatus | 'active' | string, lang: 'gu' | 'en' = 'gu') {
  switch (status) {
    case 'paid':
    case 'active':
      return {
        label: lang === 'gu' ? 'ભરાઈ ગયું (Paid)' : 'Paid',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'due_soon':
      return {
        label: lang === 'gu' ? 'નજીકમાં ભરવાનું (Due Soon)' : 'Due Soon',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    case 'in_grace':
      return {
        label: lang === 'gu' ? 'ગ્રેસ પિરિયડ (In Grace)' : 'In Grace',
        badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
      };
    case 'overdue':
      return {
        label: lang === 'gu' ? 'બાકી / મુદત વીતી (Overdue)' : 'Overdue',
        badgeClass: 'bg-red-50 text-red-700 border-red-200',
      };
    case 'lapsed':
      return {
        label: lang === 'gu' ? 'લેપ્સ / રિવાઈવલ (Lapsed)' : 'Lapsed / Expired',
        badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
      };
    case 'matured':
      return {
        label: lang === 'gu' ? 'પૂર્ણ / મેચ્યોર (Matured)' : 'Matured',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
      };
    case 'closed':
      return {
        label: lang === 'gu' ? 'બંધ (Closed)' : 'Closed',
        badgeClass: 'bg-slate-100 text-slate-500 border-slate-300',
      };
    default:
      return {
        label: String(status || 'Active'),
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
}
