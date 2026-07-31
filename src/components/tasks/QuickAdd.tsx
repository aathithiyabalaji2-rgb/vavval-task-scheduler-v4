import { CornerDownLeft, Sparkles, Wand2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { QUICK_ADD_HINT, parseQuickAdd } from '@/utils/parseQuickAdd';
import { useTaskMutations } from '@/hooks/useTasks';
import { GlassButton } from '@/components/ui';

/**
 * One-line task capture. Understands plain English so a task can be filed
 * without opening the full modal — the modal is still there for the details.
 */
export default function QuickAdd({ onExpand }: { onExpand?: () => void }) {
  const [text, setText] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { create } = useTaskMutations();

  const parsed = useMemo(() => (text.trim() ? parseQuickAdd(text) : null), [text]);

  const submit = () => {
    if (!parsed || !text.trim()) return;
    create.mutate(parsed.input);
    setText('');
    inputRef.current?.focus();
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Wand2
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-primary-400"
          />
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submit();
              }
            }}
            placeholder="Add a task in plain English…"
            aria-label="Quick add task"
            className="h-11 w-full rounded-[15px] border border-white/12 bg-white/[0.05] pl-10 pr-3 text-[13.5px] outline-none transition placeholder:text-[rgb(var(--text-muted))] focus:border-primary/50 focus:bg-white/[0.08]"
          />
        </div>
        <GlassButton
          variant="primary"
          onClick={submit}
          disabled={!text.trim() || create.isPending}
          icon={<CornerDownLeft size={15} />}
          className="shrink-0"
        >
          <span className="hidden sm:inline">Add</span>
        </GlassButton>
        {onExpand && (
          <GlassButton variant="outline" size="icon" onClick={onExpand} aria-label="Open full task form" className="shrink-0">
            <Sparkles size={15} />
          </GlassButton>
        )}
      </div>

      {/* Live read-back so it is obvious what the parser understood. */}
      <div className="flex min-h-[20px] flex-wrap items-center gap-1.5 px-1 text-[11.5px]">
        {parsed && parsed.tokens.length > 0 ? (
          <>
            <span className="text-[rgb(var(--text-muted))]">Understood:</span>
            <span className="rounded-md border border-white/12 bg-white/[0.06] px-1.5 py-0.5 font-medium">
              {parsed.input.title}
            </span>
            {parsed.tokens.map((t) => (
              <span
                key={`${t.label}-${t.value}`}
                className="rounded-md border px-1.5 py-0.5"
                style={{
                  borderColor: `${t.color ?? '#94A3B8'}55`,
                  background: `${t.color ?? '#94A3B8'}1f`,
                  color: t.color ?? 'rgb(var(--text-muted))',
                }}
              >
                {t.label}: {t.value}
              </span>
            ))}
          </>
        ) : (
          <span className="truncate text-[rgb(var(--text-muted))]">{QUICK_ADD_HINT}</span>
        )}
      </div>
    </div>
  );
}
