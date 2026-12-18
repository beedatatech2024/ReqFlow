import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Requirement } from '@/lib/store';
import { Briefcase, CalendarClock, CheckCircle2, CircleDashed, Users } from 'lucide-react';

function Card({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-white p-4 shadow-sm">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tone}`}>
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-tight text-navy-700">{value}</p>
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
      </div>
    </div>
  );
}

export function SummaryCards({ rows }: { rows: Requirement[] }) {
  const total = rows.length;
  const assigned = rows.filter((r) => r.assignmentStatus === 'Assigned').length;
  const unassigned = total - assigned;
  const onHold = rows.filter((r) => r.reqStatus.toUpperCase() === 'ON HOLD').length;
  const open = rows.filter((r) =>
    ['STILL OPEN', 'BACK OPEN', 'NEW', 'OPEN'].includes(r.reqStatus.toUpperCase()),
  ).length;

  const byClient = new Map<string, number>();
  for (const r of rows) {
    const c = r.client.trim() || 'Unknown';
    byClient.set(c, (byClient.get(c) ?? 0) + 1);
  }
  const chartData = [...byClient.entries()]
    .map(([client, count]) => ({ client, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Card label="Total requirements" value={total} tone="bg-navy-100 text-navy-700" icon={<Briefcase size={18} />} />
        <Card label="Assigned" value={assigned} tone="bg-emerald-100 text-emerald-700" icon={<CheckCircle2 size={18} />} />
        <Card label="Unassigned" value={unassigned} tone="bg-slate-200 text-slate-600" icon={<Users size={18} />} />
        <Card label="On hold" value={onHold} tone="bg-amber-100 text-amber-700" icon={<CalendarClock size={18} />} />
        <Card label="Open" value={open} tone="bg-blue-100 text-blue-700" icon={<CircleDashed size={18} />} />
      </div>
      <div className="rounded-xl bg-white p-4 shadow-sm">
        <h3 className="mb-2 text-sm font-semibold text-navy-700">Requirements per client</h3>
        {chartData.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">No data to chart yet.</p>
        ) : (
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 4, left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="client"
                  tickLine={false}
                  axisLine={false}
                  interval={0}
                  angle={-20}
                  textAnchor="end"
                  height={56}
                  tickFormatter={(v: string) => (v.length > 14 ? `${v.slice(0, 13)}…` : v)}
                />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: '#f1f5f9' }} />
                <Bar dataKey="count" fill="#1F4E78" radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
