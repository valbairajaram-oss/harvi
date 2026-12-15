export type PolicyStatus =
  | 'paid'
  | 'due_soon'
  | 'in_grace'
  | 'overdue'
  | 'lapsed'
  | 'matured'
  | 'closed';

export type PortfolioFreq = 'monthly' | 'quarterly' | 'half_yearly' | 'yearly' | 'one_time';

export interface InstallmentItem {
  dueDate: string;
  label: string;
  amount: number;
}

export function toIsoDate(val: Date | string | null | undefined): string | null {
  if (!val) return null;
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const d = String(val.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  const s = String(val).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

export function addCycle(isoDate: string, frequency: PortfolioFreq): string {
  if (frequency === 'one_time') return isoDate;
  const base = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(base.getTime())) return isoDate;
  const months =
    frequency === 'monthly'
      ? 1
      : frequency === 'quarterly'
        ? 3
        : frequency === 'half_yearly'
          ? 6
          : 12;
  base.setUTCMonth(base.getUTCMonth() + months);
  return base.toISOString().slice(0, 10);
}

function diffDays(laterIso: string, earlierIso: string): number {
  const a = new Date(`${laterIso}T00:00:00Z`).getTime();
  const b = new Date(`${earlierIso}T00:00:00Z`).getTime();
  return Math.round((a - b) / 86400000);
}

function formatPeriodLabel(isoDate: string, frequency: PortfolioFreq): string {
  const [y, m, d] = isoDate.split('-');
  if (frequency === 'yearly') return y;
  return `${d}/${m}/${y}`;
}

export function computeNextDueAfterPaidUpto(
  anchorDate: string,
  paidUptoDate: string,
  frequency: PortfolioFreq
): string {
  if (frequency === 'one_time') return paidUptoDate;
  let cursor = anchorDate;
  let guard = 0;
  while (cursor <= paidUptoDate && guard < 240) {
    cursor = addCycle(cursor, frequency);
    guard++;
  }
  return cursor;
}

export function enrichPortfolioRow(
  row: any,
  opts: { licAlertDays?: number; sipAlertDays?: number; todayIso?: string } = {}
) {
  const today = opts.todayIso || toIsoDate(new Date())!;
  const licDays = opts.licAlertDays ?? 30;
  const sipDays = opts.sipAlertDays ?? 5;
  const dueIso = toIsoDate(row.due_date) || today;
  const expiryIso = toIsoDate(row.expiry_date);
  const startIso = toIsoDate(row.start_date);
  const paidUptoIso = toIsoDate(row.paid_upto_date);
  const lastPaidIso = toIsoDate(row.last_paid_date);
  const frequency: PortfolioFreq = row.frequency || 'yearly';
  const amount = Number(row.amount || 0);
  const metaDetails =
    typeof row.meta_details === 'string'
      ? JSON.parse(row.meta_details)
      : row.meta_details || null;

  // Determine status
  let computedStatus: PolicyStatus;
  if (row.status === 'closed' || row.status === 'matured') {
    computedStatus = row.status;
  } else if (expiryIso && expiryIso < today && row.business_type === 'Vehicle Insurance') {
    computedStatus = 'lapsed';
  } else if (dueIso < today) {
    const overdueDays = diffDays(today, dueIso);
    if (row.business_type === 'LIC') {
      const graceDays = Number(metaDetails?.grace_days ?? (frequency === 'monthly' ? 15 : 30));
      if (overdueDays <= graceDays) {
        computedStatus = 'in_grace';
      } else if (overdueDays > 180) {
        computedStatus = 'lapsed';
      } else {
        computedStatus = 'overdue';
      }
    } else if (row.business_type === 'Vehicle Insurance') {
      computedStatus = 'lapsed';
    } else {
      computedStatus = 'overdue';
    }
  } else {
    const daysLeft = diffDays(dueIso, today);
    const alertWindow = row.business_type === 'Mutual Fund' ? sipDays : licDays;
    computedStatus = daysLeft <= alertWindow ? 'due_soon' : 'paid';
  }

  // Pending installments up to TODAY
  const pendingInstallments: InstallmentItem[] = [];
  if (computedStatus !== 'closed' && computedStatus !== 'matured' && frequency !== 'one_time') {
    if (row.business_type === 'Vehicle Insurance') {
      if (dueIso <= today) {
        pendingInstallments.push({
          dueDate: dueIso,
          label: formatPeriodLabel(dueIso, frequency),
          amount,
        });
      }
    } else {
      let cursor = dueIso;
      let guard = 0;
      while (cursor <= today && (!expiryIso || cursor <= expiryIso) && guard < 60) {
        pendingInstallments.push({
          dueDate: cursor,
          label: formatPeriodLabel(cursor, frequency),
          amount,
        });
        cursor = addCycle(cursor, frequency);
        guard++;
      }
    }
  }

  // Next 3 upcoming installments (future preview, e.g., 2027, 2028)
  const upcomingInstallments: InstallmentItem[] = [];
  if (computedStatus !== 'closed' && computedStatus !== 'matured' && frequency !== 'one_time') {
    let cursor = dueIso;
    let guard = 0;
    while (cursor <= today && guard < 60) {
      cursor = addCycle(cursor, frequency);
      guard++;
    }
    for (let i = 0; i < 3; i++) {
      if (expiryIso && cursor > expiryIso) break;
      upcomingInstallments.push({
        dueDate: cursor,
        label: formatPeriodLabel(cursor, frequency),
        amount,
      });
      cursor = addCycle(cursor, frequency);
    }
  }

  const pendingCount = pendingInstallments.length;
  const pendingTotalAmount = pendingCount * amount;

  return {
    ...row,
    start_date: startIso,
    paid_upto_date: paidUptoIso,
    due_date: dueIso,
    expiry_date: expiryIso,
    last_paid_date: lastPaidIso,
    meta_details: metaDetails,
    computed_status: computedStatus,
    pendingInstallments,
    upcomingInstallments,
    pendingCount,
    pendingTotalAmount,
  };
}
