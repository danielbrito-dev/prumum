'use client';

import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';

/* ── constants ──────────────────────────────────────────── */

const SECTION_COLOR = 'var(--color-chip-warning-fg)';
const SECTION_TINT = 'var(--color-chip-warning-bg)';

/* ── helpers ─────────────────────────────────────────────── */

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

/* ── types ───────────────────────────────────────────────── */

type Guide = {
  id: string;
  title: string;
  content: string | null;
  guide_type: string;
  created_at: string;
  updated_at: string;
};

/* ── page ────────────────────────────────────────────────── */

export default function ClienteManualPage() {
  const { projectId } = useParams<{ projectId: string }>();

  const { data, isLoading } = trpc.clientPortal.clientGuide.useQuery(
    { projectId, guideType: 'client_manual' },
  );

  const guide = data as unknown as Guide | null;

  return (
    <div className="mx-auto max-w-[720px]">
      {/* Header */}
      <header className="flex flex-col">
        <div className="flex items-center gap-3">
          <span className="h-px w-8" style={{ backgroundColor: SECTION_COLOR }} />
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: SECTION_COLOR }}>
            Manual do cliente
          </p>
        </div>
        <h1 className="mt-3 font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
          Manual do cliente
        </h1>
        <p className="mt-2 text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">
          Orientações sobre como acessar materiais, navegar pelo portal e interagir com o escritório ao longo do projeto.
        </p>
      </header>

      {/* Loading */}
      {isLoading && (
        <div className="mt-8 flex flex-col gap-4">
          <div className="h-6 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-4 w-full animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-4 w-full animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-4 w-3/4 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-4 w-full animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-4 w-5/6 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
        </div>
      )}

      {/* Empty */}
      {!isLoading && !guide && (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: SECTION_TINT }}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: SECTION_COLOR }}>
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 7h8M8 11h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">
            O escritório ainda não publicou este manual.
          </p>
          <p className="max-w-[360px] text-[13px] text-[var(--color-text-tertiary)]">
            Quando disponível, você encontrará orientações e guias aqui.
          </p>
        </div>
      )}

      {/* Conteudo */}
      {!isLoading && guide && (
        <div
          className="mt-8 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 sm:p-6"
          style={{ borderLeftWidth: '3px', borderLeftColor: SECTION_COLOR }}
        >
          <h2 className="font-[var(--font-display)] text-[20px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            {guide.title}
          </h2>
          {guide.content && (
            <p className="mt-4 whitespace-pre-line text-[15px] leading-[1.8] text-[var(--color-text-secondary)]">
              {guide.content}
            </p>
          )}
          <div className="mt-6 flex items-center gap-2 border-t border-[var(--color-border-default)] pt-4">
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 text-[var(--color-text-tertiary)]" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            </svg>
            <span className="text-[12px] text-[var(--color-text-tertiary)]">
              Atualizado em {formatDate(guide.updated_at)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
