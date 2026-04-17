'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { AssetPanel } from '@/components/portal/asset-panel';

/* ── constants ──────────────────────────────────────────── */

const SECTION_COLOR = '#3b82f6';
const SECTION_TINT = '#eff8ff';

/** Cores rotativas para o top border dos cards. */
const cardTopColors = ['#3b82f6', '#2e7d5b', '#c58a1c', '#c46a4a', '#b54747'];

/* ── helpers ─────────────────────────────────────────────── */

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/* ── types ───────────────────────────────────────────────── */

type ImageItem = {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  content_type: string;
  created_at: string;
};

/* ── page ────────────────────────────────────────────────── */

export default function ClienteImagensPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = trpc.clientPortal.clientImages.useQuery(
    { projectId },
  );

  const items = (data ?? []) as unknown as ImageItem[];

  return (
    <div className="mx-auto max-w-[720px]">
      {/* Header */}
      <header className="flex flex-col">
        <div className="flex items-center gap-3">
          <span className="h-px w-8" style={{ backgroundColor: SECTION_COLOR }} />
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: SECTION_COLOR }}>
            Imagens e 3D
          </p>
        </div>
        <h1 className="mt-3 font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
          Imagens e materiais visuais
        </h1>
        <p className="mt-2 text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">
          Visualize renders, imagens de referência e materiais em 3D compartilhados pela equipe.
        </p>
      </header>

      {/* Loading */}
      {isLoading && (
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="animate-pulse overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)]"
            >
              <div className="aspect-[4/3] bg-[var(--color-bg-surface-subtle)]" />
              <div className="flex flex-col gap-2 p-4">
                <div className="h-4 w-3/4 rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-3 w-1/2 rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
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
              <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">
            Nenhuma imagem ou material visual disponível.
          </p>
          <p className="max-w-[360px] text-[13px] text-[var(--color-text-tertiary)]">
            Quando renders, fotos ou materiais 3D forem compartilhados, aparecerão aqui.
          </p>
        </div>
      )}

      {/* Item count + Grid de cards */}
      {!isLoading && items.length > 0 && (
        <>
          <div className="mt-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
            <span
              className="text-[11px] font-semibold"
              style={{ color: SECTION_COLOR, backgroundColor: SECTION_TINT, padding: '2px 8px', borderRadius: '999px' }}
            >
              {items.length} {items.length === 1 ? 'imagem' : 'imagens'}
            </span>
          </div>

          <div className="mt-4 flex flex-col gap-4">
            {/* Grid de cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item, idx) => {
                const topColor = cardTopColors[idx % cardTopColors.length]!;
                const isExpanded = expandedId === item.id;
                return (
                  <div
                    key={item.id}
                    className="group cursor-pointer overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]"
                    style={{
                      borderTopWidth: '3px',
                      borderTopColor: topColor,
                      outline: isExpanded ? `2px solid ${SECTION_COLOR}` : 'none',
                      outlineOffset: '-2px',
                    }}
                    onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  >
                    {/* Placeholder visual */}
                    <div className="flex aspect-[4/3] items-center justify-center bg-[var(--color-bg-surface-subtle)]">
                      <div
                        className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                        style={{ backgroundColor: SECTION_TINT, color: SECTION_COLOR }}
                      >
                        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
                          <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
                          <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
                          <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    </div>

                    {/* Info */}
                    <div className="flex flex-col gap-1.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="truncate text-[14px] font-medium text-[var(--color-text-primary)] transition-colors duration-200 group-hover:text-[var(--color-brand-accent)]">
                          {item.title}
                        </h3>
                        <svg
                          className={`h-3.5 w-3.5 shrink-0 text-[var(--color-text-tertiary)] transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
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
                      <div className="flex items-center gap-2 text-[11.5px] text-[var(--color-text-tertiary)]">
                        {item.category && (
                          <>
                            <span
                              className="inline-flex items-center rounded-[var(--radius-full)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em]"
                              style={{ color: SECTION_COLOR, backgroundColor: SECTION_TINT }}
                            >
                              {item.category}
                            </span>
                            <span>·</span>
                          </>
                        )}
                        <span>{formatDate(item.created_at)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Painel de assets expandido (abaixo do grid) */}
            {expandedId && (
              <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)]">
                <div className="flex items-center gap-2 border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-2.5">
                  <span className="text-[13px] font-medium text-[var(--color-text-primary)]">
                    {items.find((i) => i.id === expandedId)?.title}
                  </span>
                  <span className="text-[12px] text-[var(--color-text-tertiary)]">— arquivos</span>
                </div>
                <AssetPanel type="image" itemId={expandedId} projectId={projectId} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
