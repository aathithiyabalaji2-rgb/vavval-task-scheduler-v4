import { Keyboard } from 'lucide-react';
import { useUI } from '@/contexts/UIContext';
import { Modal } from '@/components/ui';

const GROUPS: { title: string; items: [string, string][] }[] = [
  {
    title: 'Global',
    items: [
      ['⌘ / Ctrl + K', 'Open command palette'],
      ['N', 'New task'],
      ['F', 'Toggle focus mode'],
      ['?', 'Show this sheet'],
      ['Esc', 'Close anything open'],
    ],
  },
  {
    title: 'Navigate',
    items: [
      ['G', 'Dashboard'],
      ['T', 'Tasks'],
      ['C', 'Calendar'],
      ['A', 'Analytics'],
    ],
  },
  {
    title: 'Quick add syntax',
    items: [
      ['tomorrow, friday', 'Sets the due date'],
      ['6pm, 17:30', 'Sets the start time'],
      ['#study', 'Sets the category'],
      ['!high', 'Sets the priority'],
      ['90m, 2h', 'Sets the estimate'],
    ],
  },
];

/** Cheat sheet, opened with "?" from anywhere. */
export default function ShortcutsOverlay() {
  const { shortcutsOpen, setShortcutsOpen } = useUI();

  return (
    <Modal
      open={shortcutsOpen}
      onClose={() => setShortcutsOpen(false)}
      title="Keyboard shortcuts"
      icon={<Keyboard size={18} />}
      size="lg"
    >
      <div className="grid gap-5 sm:grid-cols-3">
        {GROUPS.map((g) => (
          <section key={g.title} className="space-y-2">
            <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[rgb(var(--text-muted))]">
              {g.title}
            </h4>
            {g.items.map(([key, label]) => (
              <div key={key} className="flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-[12.5px] text-[rgb(var(--text-muted))]">{label}</span>
                <kbd className="shrink-0 rounded-lg border border-white/15 bg-white/10 px-2 py-0.5 text-[11px] font-medium">
                  {key}
                </kbd>
              </div>
            ))}
          </section>
        ))}
      </div>
    </Modal>
  );
}
