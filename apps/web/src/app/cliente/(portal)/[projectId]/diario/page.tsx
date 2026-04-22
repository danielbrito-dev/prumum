'use client';

import { useParams } from 'next/navigation';
import { useMemo } from 'react';
import { trpc } from '@/lib/trpc/client';

/* ── constants ──────────────────────────────────────────── */

const SECTION_COLOR = 'var(--color-chip-accent-fg)';
const SECTION_TINT = 'var(--color-chip-accent-bg)';

/* ── helpers ─────────────────────────────────────────────── */

function parseLocalDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, m! - 1, d!);
}

function formatFullDate(iso: string) {
  return parseLocalDate(iso).toLocaleDateString('pt-BR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function formatWeekday(iso: string) {
  const wd = parseLocalDate(iso).toLocaleDateString('pt-BR', { weekday: 'long' });
  return wd.charAt(0).toUpperCase() + wd.slice(1);
}

/* ── types ───────────────────────────────────────────────── */

type JournalEntry = {
  id: string;
  title: string;
  content: string | null;
  entry_date: string;
  created_at: string;
};

type DateGroup = { date: string; items: JournalEntry[] };

function groupByDate(entries: JournalEntry[]): DateGroup[] {
  const map = new Map<string, JournalEntry[]>();
  for (const e of entries) {
    const arr = map.get(e.entry_date);
    if (arr) arr.push(e);
    else map.set(e.entry_date, [e]);
  }
  return Array.from(map.entries()).map(([date, items]) => ({ date, items }));
}

/**
 * Cores rotativas para os indicadores de data.
 */
const dateColors = [
  { accent: 'var(--color-chip-info-fg)', tint: 'var(--color-chip-info-bg)' },
  { accent: 'var(--color-chip-success-fg)', tint: 'var(--color-chip-success-bg)' },
  { accent: 'var(--color-chip-warning-fg)', tint: 'var(--color-chip-warning-bg)' },
  { accent: 'var(--color-chip-error-fg)', tint: 'var(--color-chip-error-bg)' },
  { accent: 'var(--color-chip-accent-fg)', tint: 'var(--color-chip-accent-bg)' },
];

/* ── page ────────────────────────────────────────────────── */

export default function ClienteDiarioPage() {
  const { projectId } = useParams<{ projectId: string }>();

  const { data, isLoading } = trpc.clientPortal.clientJournal.useQuery(
    { projectId },
  );

  const entries = (data ?? []) as unknown as JournalEntry[];
  const groups = useMemo(() => groupByDate(entries), [entries]);

  return (
    <div className="mx-auto max-w-[720px]">
      {/* Header */}
      <header className="flex flex-col">
        <div className="flex items-center gap-3">
          <span className="h-px w-8" style={{ backgroundColor: SECTION_COLOR }} />
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: SECTION_COLOR }}>
            Diário da obra
          </p>
        </div>
        <h1 className="mt-3 font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
          Diario do projeto
        </h1>
        <p className="mt-2 text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">
          Registros cronológicos de decisões, alinhamentos e observações importantes feitas ao longo do projeto.
        </p>
      </header>

      {/* Loading */}
      {isLoading && (
        <div className="mt-8 flex flex-col gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="flex flex-col gap-3">
              <div className="h-5 w-40 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] p-4">
                <div className="h-4 w-52 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="mt-2 h-3 w-full animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="mt-1.5 h-3 w-3/4 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && entries.length === 0 && (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: SECTION_TINT }}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: SECTION_COLOR }}>
              <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M8 14h4M8 17h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">
            Nenhum registro no diário disponível.
          </p>
          <p className="max-w-[360px] text-[13px] text-[var(--color-text-tertiary)]">
            Quando a equipe adicionar registros ao diário, eles aparecerão aqui em ordem cronológica.
          </p>
        </div>
      )}

      {/* Item count */}
      {!isLoading && groups.length > 0 && (
        <>
          <div className="mt-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
            <span
              className="text-[11px] font-semibold"
              style={{ color: SECTION_COLOR, backgroundColor: SECTION_TINT, padding: '2px 8px', borderRadius: '999px' }}
            >
              {entries.length} {entries.length === 1 ? 'registro' : 'registros'}
            </span>
          </div>

          {/* Timeline agrupada por data */}
          <div className="mt-6 flex flex-col gap-8">
            {groups.map((group, groupIdx) => {
              const color = dateColors[groupIdx % dateColors.length]!;
              return (
                <div key={group.date}>
                  {/* Header da data */}
                  <div className="flex items-center gap-3 pb-3">
                    <div
                      className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-[var(--radius-md)] text-white"
                      style={{ backgroundColor: color.accent }}
                    >
                      <span className="text-[15px] font-bold leading-none">
                        {parseLocalDate(group.date).getDate()}
                      </span>
                      <span className="text-[8px] font-semibold uppercase leading-none tracking-[0.06em]">
                        {parseLocalDate(group.date).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                      </span>
                    </div>
                    <div className="flex flex-1 items-center gap-2">
                      <div>
                        <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                          {formatFullDate(group.date)}
                        </p>
                        <p className="text-[11px] text-[var(--color-text-tertiary)]">
                          {formatWeekday(group.date)}
                        </p>
                      </div>
                      <span
                        className="ml-auto text-[10px] font-semibold"
                        style={{ color: color.accent, backgroundColor: color.tint, padding: '1px 6px', borderRadius: '999px' }}
                      >
                        {group.items.length}
                      </span>
                    </div>
                  </div>

                  {/* Entradas do dia */}
                  <div className="flex flex-col gap-3">
                    {group.items.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                        style={{ borderLeftColor: color.accent, borderLeftWidth: '3px' }}
                      >
                        <h4 className="flex items-center gap-2 text-[14px] font-medium leading-snug text-[var(--color-text-primary)]">
                          <svg viewBox="0 0 6 6" className="h-1.5 w-1.5 shrink-0">
                            <circle cx="3" cy="3" r="3" fill={color.accent} />
                          </svg>
                          {entry.title}
                        </h4>
                        {entry.content && (
                          <p className="mt-1.5 whitespace-pre-line text-[13px] leading-[1.7] text-[var(--color-text-secondary)]">
                            {entry.content}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
