import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis,
} from 'recharts';
import { Award, BookOpenCheck, Clock, Flame, GraduationCap, Target } from 'lucide-react';
import { useState } from 'react';
import StatCard from '@/components/dashboard/StatCard';
import { CardSkeleton, ErrorState, GlassCard, ProgressRing, Segmented } from '@/components/ui';
import { CATEGORIES, categoryMeta, priorityMeta } from '@/constants';
import { useAnalytics } from '@/hooks/useTasks';
import type { TaskCategory, TaskPriority } from '@/types';
import { format, minutesToHuman, toDate } from '@/utils/date';

const AXIS = { stroke: 'rgba(148,163,184,0.55)', fontSize: 11 };

function ChartCard({ title, subtitle, children, height = 260 }: {
  title: string; subtitle?: string; children: React.ReactNode; height?: number;
}) {
  return (
    <GlassCard hover={false}>
      <div className="mb-4">
        <h3 className="font-display text-[15px] font-semibold">{title}</h3>
        {subtitle && <p className="text-[11.5px] text-[rgb(var(--text-muted))]">{subtitle}</p>}
      </div>
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {children as React.ReactElement}
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}

const tooltipStyle = {
  background: 'rgb(24,29,51)',
  border: '1px solid rgba(255,255,255,0.16)',
  borderRadius: 14,
  fontSize: 12.5,
  color: '#F8FAFC',
  boxShadow: '0 20px 50px -20px rgba(0,0,0,0.9)',
};

export default function Analytics() {
  const [range, setRange] = useState<'7' | '30' | '90'>('30');
  const { data, isLoading, isError, refetch } = useAnalytics(Number(range));

  if (isError) return <ErrorState onRetry={() => refetch()} />;
  if (isLoading || !data) {
    return (
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} rows={2} />)}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <CardSkeleton rows={8} />
          <CardSkeleton rows={8} />
        </div>
      </div>
    );
  }

  const { totals, trend, byCategory, byPriority, byStatus } = data;
  const completionRate = totals.total ? Math.round((totals.completed / totals.total) * 100) : 0;
  const examRate = totals.exams_total ? Math.round((totals.exams_done / totals.exams_total) * 100) : 0;
  const pendingRate = 100 - completionRate;

  const trendData = trend.map((t) => ({ ...t, label: format(toDate(t.date) ?? new Date(), 'dd MMM') }));
  const categoryData = byCategory.map((c) => ({
    ...c,
    label: categoryMeta(c.name as TaskCategory).label,
    fill: categoryMeta(c.name as TaskCategory).color,
  }));
  const priorityData = byPriority.map((p) => ({
    ...p,
    label: priorityMeta(p.name as TaskPriority).label,
    fill: priorityMeta(p.name as TaskPriority).color,
  }));

  return (
    <div className="space-y-5 pb-6">
      <GlassCard hover={false} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold">Performance overview</h2>
          <p className="text-[12.5px] text-[rgb(var(--text-muted))]">
            {totals.total} tasks tracked · {minutesToHuman(totals.study_minutes)} of focused study logged
          </p>
        </div>
        <Segmented
          value={range}
          onChange={setRange}
          size="sm"
          options={[
            { value: '7', label: '7 days' },
            { value: '30', label: '30 days' },
            { value: '90', label: '90 days' },
          ]}
        />
      </GlassCard>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Completion" value={completionRate} suffix="%" icon={Target} color="#22C55E" progress={completionRate} hint={`${totals.completed} of ${totals.total} done`} />
        <StatCard label="Study time" value={Math.round(totals.study_minutes / 60)} suffix="h" icon={Clock} color="#8B5CF6" hint={minutesToHuman(totals.study_minutes)} delay={0.05} />
        <StatCard label="Assignments done" value={totals.assignments_done} icon={BookOpenCheck} color="#60A5FA" delay={0.1} />
        <StatCard label="Overdue" value={totals.overdue} icon={Flame} color="#EF4444" hint={totals.overdue ? 'Clear these first' : 'All caught up'} delay={0.15} />
      </div>

      {/* Rings */}
      <GlassCard hover={false}>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Completed', value: completionRate, color: '#22C55E', icon: Award },
            { label: 'Pending', value: pendingRate, color: '#F59E0B', icon: Target },
            { label: 'Exam progress', value: examRate, color: '#EF4444', icon: GraduationCap },
            {
              label: 'Daily average',
              value: Math.min(100, Math.round((trend.reduce((s, t) => s + t.completed, 0) / Math.max(trend.length, 1)) * 20)),
              color: '#60A5FA',
              icon: Flame,
            },
          ].map((r) => (
            <div key={r.label} className="flex flex-col items-center gap-3">
              <ProgressRing value={r.value} size={116} stroke={9} color={r.color} sub={r.label} />
              <p className="flex items-center gap-1.5 text-[12px] text-[rgb(var(--text-muted))]">
                <r.icon size={13} style={{ color: r.color }} /> {r.label}
              </p>
            </div>
          ))}
        </div>
      </GlassCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard title="Completion trend" subtitle={`Tasks completed vs pending over the last ${range} days`} height={280}>
          <AreaChart data={trendData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="gDone" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22C55E" stopOpacity={0.55} />
                <stop offset="100%" stopColor="#22C55E" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="gPend" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.5} />
                <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.07)" vertical={false} />
            <XAxis dataKey="label" {...AXIS} tickLine={false} axisLine={false} minTickGap={22} />
            <YAxis {...AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
            <RTooltip contentStyle={tooltipStyle} cursor={{ stroke: 'rgba(255,255,255,0.18)' }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="completed" name="Completed" stroke="#22C55E" strokeWidth={2.5} fill="url(#gDone)" />
            <Area type="monotone" dataKey="pending" name="Pending" stroke="#8B5CF6" strokeWidth={2.5} fill="url(#gPend)" />
          </AreaChart>
        </ChartCard>

        <ChartCard title="Study minutes" subtitle="Focused time logged per day" height={280}>
          <LineChart data={trendData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.07)" vertical={false} />
            <XAxis dataKey="label" {...AXIS} tickLine={false} axisLine={false} minTickGap={22} />
            <YAxis {...AXIS} tickLine={false} axisLine={false} />
            <RTooltip contentStyle={tooltipStyle} formatter={(v: unknown) => [`${Number(v)} min`, 'Study time']} />
            <Line
              type="monotone" dataKey="minutes" stroke="#60A5FA" strokeWidth={3}
              dot={{ r: 3, fill: '#60A5FA', strokeWidth: 0 }}
              activeDot={{ r: 6, fill: '#60A5FA', stroke: '#fff', strokeWidth: 2 }}
            />
          </LineChart>
        </ChartCard>

        <ChartCard title="Tasks by category" subtitle="Where your effort goes" height={300}>
          <PieChart>
            <RTooltip contentStyle={tooltipStyle} />
            <Pie
              data={categoryData}
              dataKey="value"
              nameKey="label"
              innerRadius={62}
              outerRadius={100}
              paddingAngle={3}
              stroke="rgba(255,255,255,0.12)"
            >
              {categoryData.map((c) => <Cell key={c.name} fill={c.fill} />)}
            </Pie>
            <Legend wrapperStyle={{ fontSize: 11.5 }} />
          </PieChart>
        </ChartCard>

        <ChartCard title="Priority breakdown" subtitle="Total vs completed by priority" height={300}>
          <BarChart data={priorityData} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.07)" vertical={false} />
            <XAxis dataKey="label" {...AXIS} tickLine={false} axisLine={false} />
            <YAxis {...AXIS} tickLine={false} axisLine={false} allowDecimals={false} />
            <RTooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="value" name="Total" radius={[10, 10, 0, 0]}>
              {priorityData.map((p) => <Cell key={p.name} fill={p.fill} fillOpacity={0.45} />)}
            </Bar>
            <Bar dataKey="completed" name="Completed" radius={[10, 10, 0, 0]}>
              {priorityData.map((p) => <Cell key={`${p.name}-c`} fill={p.fill} />)}
            </Bar>
          </BarChart>
        </ChartCard>
      </div>

      {/* Category table */}
      <GlassCard hover={false}>
        <h3 className="mb-4 font-display text-[15px] font-semibold">Category performance</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-[13px]">
            <thead>
              <tr className="text-[11px] uppercase tracking-wider text-[rgb(var(--text-muted))]">
                <th className="pb-3 font-medium">Category</th>
                <th className="pb-3 font-medium">Total</th>
                <th className="pb-3 font-medium">Completed</th>
                <th className="pb-3 font-medium">Rate</th>
              </tr>
            </thead>
            <tbody>
              {categoryData.map((c) => {
                const rate = c.value ? Math.round((c.completed / c.value) * 100) : 0;
                const Icon = categoryMeta(c.name as TaskCategory).icon;
                return (
                  <tr key={c.name} className="border-t border-white/[0.07]">
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-2">
                        <Icon size={14} style={{ color: c.fill }} />
                        {c.label}
                      </span>
                    </td>
                    <td className="py-2.5 tabular-nums">{c.value}</td>
                    <td className="py-2.5 tabular-nums">{c.completed}</td>
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                          <span className="block h-full rounded-full" style={{ width: `${rate}%`, background: c.fill }} />
                        </span>
                        <span className="tabular-nums text-[12px]" style={{ color: c.fill }}>{rate}%</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
              {categoryData.length === 0 && (
                <tr><td colSpan={4} className="py-8 text-center text-[rgb(var(--text-muted))]">No data yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-4 text-[11.5px] text-[rgb(var(--text-muted))]">
          Status mix: {byStatus.map((s) => `${s.name.replace('_', ' ')} ${s.value}`).join(' · ') || '—'}
        </p>
        <p className="mt-1 text-[11.5px] text-[rgb(var(--text-muted))]">
          Categories tracked: {CATEGORIES.length}
        </p>
      </GlassCard>
    </div>
  );
}
