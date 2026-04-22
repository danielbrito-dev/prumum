/**
 * Labels e tonalidades auxiliares para classificação de projetos
 * (tipo de projeto + prioridade).
 */

export type ProjectTypeValue =
  | 'interiors'
  | 'construction'
  | 'reform'
  | 'consulting'
  | 'landscaping'
  | 'other';

export type ProjectPriorityValue = 'low' | 'medium' | 'high' | 'urgent';

export type BadgeTone = 'neutral' | 'info' | 'warning' | 'error' | 'success';

export const PROJECT_TYPE_LABELS: Record<string, string> = {
  interiors: 'Interiores',
  construction: 'Construção',
  reform: 'Reforma',
  consulting: 'Consultoria',
  landscaping: 'Paisagismo',
  other: 'Outro',
};

export const PROJECT_TYPE_OPTIONS: ReadonlyArray<{ value: ProjectTypeValue; label: string }> = [
  { value: 'interiors', label: 'Interiores' },
  { value: 'construction', label: 'Construção' },
  { value: 'reform', label: 'Reforma' },
  { value: 'consulting', label: 'Consultoria' },
  { value: 'landscaping', label: 'Paisagismo' },
  { value: 'other', label: 'Outro' },
];

export const PROJECT_PRIORITY_LABELS: Record<string, string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  urgent: 'Urgente',
};

export const PROJECT_PRIORITY_OPTIONS: ReadonlyArray<{ value: ProjectPriorityValue; label: string }> = [
  { value: 'low', label: 'Baixa' },
  { value: 'medium', label: 'Média' },
  { value: 'high', label: 'Alta' },
  { value: 'urgent', label: 'Urgente' },
];

export const PROJECT_PRIORITY_TONES: Record<string, BadgeTone> = {
  low: 'info',
  medium: 'neutral',
  high: 'warning',
  urgent: 'error',
};

/* ── Tarefas ───────────────────────────────────────────── */

export type TaskStatusValue = 'todo' | 'doing' | 'done' | 'blocked';

export const TASK_STATUS_LABELS: Record<string, string> = {
  todo: 'A fazer',
  doing: 'Em andamento',
  done: 'Concluído',
  blocked: 'Travado',
};

export const TASK_STATUS_OPTIONS: ReadonlyArray<{ value: TaskStatusValue; label: string }> = [
  { value: 'todo', label: 'A fazer' },
  { value: 'doing', label: 'Em andamento' },
  { value: 'done', label: 'Concluído' },
  { value: 'blocked', label: 'Travado' },
];

export const TASK_STATUS_TONES: Record<string, BadgeTone> = {
  todo: 'neutral',
  doing: 'warning',
  done: 'success',
  blocked: 'error',
};

export const TASK_STATUS_COLORS: Record<string, { accentColor: string; accentBg: string }> = {
  todo: { accentColor: '#5b6b7f', accentBg: '#f0f2f5' },
  doing: { accentColor: '#c58a1c', accentBg: '#fff7e6' },
  done: { accentColor: '#2e7d5b', accentBg: '#ecfdf3' },
  blocked: { accentColor: '#b54747', accentBg: '#fef3f2' },
};

// Reuso das labels/tons de prioridade
export const TASK_PRIORITY_LABELS = PROJECT_PRIORITY_LABELS;
export const TASK_PRIORITY_TONES = PROJECT_PRIORITY_TONES;
export const TASK_PRIORITY_OPTIONS = PROJECT_PRIORITY_OPTIONS;

/* ── Reuniões / visitas ────────────────────────────────── */

export type MeetingKindValue = 'meeting' | 'visit';
export type MeetingStatusValue = 'scheduled' | 'done' | 'cancelled';

export const MEETING_KIND_LABELS: Record<string, string> = {
  meeting: 'Reunião',
  visit: 'Visita à obra',
};

export const MEETING_KIND_OPTIONS: ReadonlyArray<{ value: MeetingKindValue; label: string }> = [
  { value: 'meeting', label: 'Reunião' },
  { value: 'visit', label: 'Visita à obra' },
];

export const MEETING_STATUS_LABELS: Record<string, string> = {
  scheduled: 'Agendada',
  done: 'Realizada',
  cancelled: 'Cancelada',
};

export const MEETING_STATUS_OPTIONS: ReadonlyArray<{ value: MeetingStatusValue; label: string }> = [
  { value: 'scheduled', label: 'Agendada' },
  { value: 'done', label: 'Realizada' },
  { value: 'cancelled', label: 'Cancelada' },
];

export const MEETING_STATUS_TONES: Record<string, BadgeTone> = {
  scheduled: 'info',
  done: 'success',
  cancelled: 'neutral',
};

/* ── Time tracking ─────────────────────────────────────── */

export function formatMinutes(mins: number | null | undefined): string {
  if (!mins || mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
