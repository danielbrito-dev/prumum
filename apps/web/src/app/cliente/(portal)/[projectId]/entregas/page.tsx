'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { AssetPanel } from '@/components/portal/asset-panel';

/* ── constants ──────────────────────────────────────────── */

const SECTION_COLOR = 'var(--color-chip-error-fg)';
const SECTION_TINT = 'var(--color-chip-error-bg)';

/* ── helpers ─────────────────────────────────────────────── */

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

const contentTypeMeta: Record<string, { label: string; bg: string; text: string; icon: React.ReactNode }> = {
  file: {
    label: 'Arquivo',
    bg: 'var(--color-neutral-200)',
    text: 'var(--color-neutral-600)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path d="M6 2h8.5L19 6.5V22H6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14 2v5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  image: {
    label: 'Imagem',
    bg: 'var(--color-info-100)',
    text: 'var(--color-info-500)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  pdf: {
    label: 'PDF',
    bg: 'color-mix(in oklab, var(--color-error-500) 14%, white)',
    text: 'var(--color-error-500)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path d="M6 2h8.5L19 6.5V22H6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14 2v5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  spreadsheet: {
    label: 'Planilha',
    bg: 'var(--color-success-100)',
    text: 'var(--color-success-500)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 9h18M3 15h18M9 3v18" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  link: {
    label: 'Link',
    bg: 'var(--color-warning-100)',
    text: 'var(--color-warning-500)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path d="M10 14l4-4M8.5 13.5l-2.3 2.3a2.1 2.1 0 0 0 3 3l2.3-2.3M12.5 10.5l2.3-2.3a2.1 2.1 0 0 1 3 3L15.5 13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
  rich_text: {
    label: 'Texto',
    bg: 'color-mix(in oklab, var(--color-brand-accent) 14%, white)',
    text: 'var(--color-brand-accent)',
    icon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
        <path d="M4 7h16M4 12h10M4 17h13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
  },
};

/* ── types ───────────────────────────────────────────────── */

type DeliveryItem = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  content_type: string;
  created_at: string;
};

/* ── page ────────────────────────────────────────────────── */

export default function ClienteEntregasPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = trpc.clientPortal.clientDeliveries.useQuery(
    { projectId },
  );

  const items = (data ?? []) as unknown as DeliveryItem[];

  return (
    <div className="mx-auto max-w-[720px]">
      {/* Header */}
      <header className="flex flex-col">
        <div className="flex items-center gap-3">
          <span className="h-px w-8" style={{ backgroundColor: SECTION_COLOR }} />
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: SECTION_COLOR }}>
            Materiais
          </p>
        </div>
        <h1 className="mt-3 font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
          Materiais do projeto
        </h1>
        <p className="mt-2 text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">
          Aqui você encontra os materiais e documentos técnicos produzidos pela equipe — detalhamento,
          marcenaria, marmoraria, finalização e outros arquivos do projeto.
        </p>
      </header>

      {/* Loading */}
      {isLoading && (
        <div className="mt-8 flex flex-col">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-4 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2"
            >
              <div className="h-10 w-10 shrink-0 animate-pulse rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="flex flex-1 flex-col gap-1.5">
                <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-3 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && items.length === 0 && (
        <div className="mt-8 flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: SECTION_TINT }}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: SECTION_COLOR }}>
              <path d="M6 2h8.5L19 6.5V22H6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M14 2v5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">
            O escritório ainda não compartilhou materiais.
          </p>
          <p className="max-w-[360px] text-[13px] text-[var(--color-text-tertiary)]">
            Quando materiais forem disponibilizados, aparecerão aqui.
          </p>
        </div>
      )}

      {/* Item count */}
      {!isLoading && items.length > 0 && (
        <>
          <div className="mt-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
            <span
              className="text-[11px] font-semibold"
              style={{ color: SECTION_COLOR, backgroundColor: SECTION_TINT, padding: '2px 8px', borderRadius: '999px' }}
            >
              {items.length} {items.length === 1 ? 'item' : 'itens'}
            </span>
          </div>

          {/* Lista */}
          <div role="list" className="mt-4 flex flex-col gap-2">
            {items.map((item) => {
              const meta = contentTypeMeta[item.content_type] ?? contentTypeMeta.file!;
              const isExpanded = expandedId === item.id;
              return (
                <div
                  key={item.id}
                  role="listitem"
                  className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] mb-2 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
                  style={{ borderLeftWidth: '2px', borderLeftColor: isExpanded ? SECTION_COLOR : 'transparent' }}
                  onMouseEnter={(e) => { if (!isExpanded) e.currentTarget.style.borderLeftColor = SECTION_COLOR; }}
                  onMouseLeave={(e) => { if (!isExpanded) e.currentTarget.style.borderLeftColor = 'transparent'; }}
                >
                  <div
                    className="group flex cursor-pointer items-center gap-4 px-4 py-4"
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  >
                    {/* Icone do tipo */}
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-lg)]"
                      style={{ backgroundColor: meta.bg, color: meta.text }}
                    >
                      {meta.icon}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[15px] font-medium text-[var(--color-text-primary)] transition-colors duration-200 group-hover:text-[var(--color-brand-accent)]">
                          {item.title}
                        </span>
                        {item.category && (
                          <span
                            className="inline-flex shrink-0 items-center rounded-[var(--radius-full)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.06em]"
                            style={{ color: SECTION_COLOR, backgroundColor: SECTION_TINT }}
                          >
                            {item.category}
                          </span>
                        )}
                      </div>
                      <span className="text-[12.5px] text-[var(--color-text-tertiary)]">
                        {meta.label} · {formatDate(item.created_at)}
                      </span>
                    </div>

                    {/* Chevron */}
                    <svg
                      className={`h-4 w-4 shrink-0 text-[var(--color-text-tertiary)] transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
                      viewBox="0 0 16 16"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M6 4l4 4-4 4" />
                    </svg>
                  </div>

                  {/* Painel de assets expandido */}
                  {isExpanded && (
                    <AssetPanel type="delivery" itemId={item.id} projectId={projectId} />
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
