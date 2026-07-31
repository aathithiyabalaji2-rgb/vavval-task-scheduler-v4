import type { Task } from '@/types';

const download = (name: string, mime: string, content: string) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

const CSV_FIELDS: (keyof Task)[] = [
  'title', 'category', 'priority', 'status', 'due_date', 'start_time', 'end_time',
  'estimated_duration', 'progress', 'notes', 'created_at', 'completed_at',
];

export function exportCSV(tasks: Task[], filename = 'vavval-tasks.csv') {
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [
    CSV_FIELDS.join(','),
    ...tasks.map((t) => CSV_FIELDS.map((f) => escape(t[f])).join(',')),
  ];
  download(filename, 'text/csv;charset=utf-8', rows.join('\n'));
}

export function exportJSON(tasks: Task[], filename = 'vavval-tasks.json') {
  download(filename, 'application/json', JSON.stringify(tasks, null, 2));
}
