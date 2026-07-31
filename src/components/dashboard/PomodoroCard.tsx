import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { usePomodoro } from '@/hooks/usePomodoro';
import { GlassButton, GlassCard, ProgressRing, Segmented } from '@/components/ui';

export default function PomodoroCard({ taskTitle }: { taskTitle?: string | null }) {
  const p = usePomodoro();

  return (
    <GlassCard className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-[15px] font-semibold">Focus timer</h3>
          <p className="truncate text-[11.5px] text-[rgb(var(--text-muted))]">
            {taskTitle ? `On: ${taskTitle}` : 'Pomodoro · 25 / 5 / 15'}
          </p>
        </div>
        <span className="rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] text-[rgb(var(--text-muted))]">
          {p.rounds} round{p.rounds === 1 ? '' : 's'}
        </span>
      </div>

      <div className="flex items-center gap-5">
        <ProgressRing
          value={p.progress}
          size={104}
          stroke={9}
          color={p.mode === 'focus' ? '#8B5CF6' : '#22C55E'}
          label={p.label}
          sub={p.mode.replace('_', ' ')}
        />
        <div className="flex-1 space-y-3">
          <Segmented
            size="sm"
            value={p.mode}
            onChange={p.setMode}
            options={[
              { value: 'focus', label: 'Focus' },
              { value: 'short_break', label: 'Short' },
              { value: 'long_break', label: 'Long' },
            ]}
          />
          <div className="flex gap-2">
            {p.running ? (
              <GlassButton size="sm" variant="outline" icon={<Pause size={14} />} onClick={p.pause}>
                Pause
              </GlassButton>
            ) : (
              <GlassButton size="sm" variant="primary" icon={<Play size={14} />} onClick={p.start}>
                Start
              </GlassButton>
            )}
            <GlassButton size="sm" variant="ghost" icon={<RotateCcw size={14} />} onClick={p.reset}>
              Reset
            </GlassButton>
          </div>
          <p className="flex items-center gap-1.5 text-[11px] text-[rgb(var(--text-muted))]">
            <Timer size={12} /> Deep work in short, protected blocks.
          </p>
        </div>
      </div>
    </GlassCard>
  );
}
