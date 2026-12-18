import type { Requirement } from '@/lib/store';

export function statusBadgeClass(status: string): string {
  const s = (status || '').trim().toUpperCase();
  if (s === 'ON HOLD') return 'bg-amber-100 text-amber-800 ring-amber-600/20';
  if (s === 'CLOSED') return 'bg-red-100 text-red-800 ring-red-600/20';
  if (['STILL OPEN', 'BACK OPEN', 'NEW', 'OPEN'].includes(s))
    return 'bg-emerald-100 text-emerald-800 ring-emerald-600/20';
  if (s === 'NOTES') return 'bg-blue-100 text-blue-800 ring-blue-600/20';
  return 'bg-slate-100 text-slate-700 ring-slate-500/20';
}

export function assignmentBadgeClass(status: string): string {
  return status === 'Assigned'
    ? 'bg-emerald-100 text-emerald-800 ring-emerald-600/20'
    : 'bg-slate-100 text-slate-600 ring-slate-500/20';
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusBadgeClass(status)}`}
    >
      {status || '—'}
    </span>
  );
}

export function AssignmentBadge({ requirement }: { requirement: Requirement }) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${assignmentBadgeClass(requirement.assignmentStatus)}`}
    >
      {requirement.assignmentStatus}
    </span>
  );
}
