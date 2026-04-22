'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';

const portalSections = [
  {
    href: 'fases',
    title: 'Fases',
    description: 'Acompanhe o andamento e aprove etapas do projeto.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M4 4h14l-3 4 3 4H4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M4 4v18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-success-fg)',
    bg: 'var(--color-chip-success-bg)',
  },
  {
    href: 'entregas',
    title: 'Materiais',
    description: 'Arquivos e documentos técnicos compartilhados pelo escritório.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M6 2h8.5L19 6.5V22H6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14 2v5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-error-fg)',
    bg: 'var(--color-chip-error-bg)',
  },
  {
    href: 'diario',
    title: 'Diário da obra',
    description: 'Registros cronológicos com atualizações do projeto.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M8 14h4M8 17h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-accent-fg)',
    bg: 'var(--color-chip-accent-bg)',
  },
  {
    href: 'imagens',
    title: 'Imagens e 3D',
    description: 'Fotografias, renders e materiais visuais do projeto.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: 'var(--color-chip-info-fg)',
    bg: 'var(--color-chip-info-bg)',
  },
  {
    href: 'compras',
    title: 'Lista de compras',
    description: 'Listas de materiais e indicações de fornecedores.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M3 6h18" stroke="currentColor" strokeWidth="1.5" />
        <path d="M16 10a4 4 0 0 1-8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-success-fg)',
    bg: 'var(--color-chip-success-bg)',
  },
  {
    href: 'manual',
    title: 'Manual do cliente',
    description: 'Orientações e guias preparados para você.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 7h8M8 11h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: 'var(--color-chip-warning-fg)',
    bg: 'var(--color-chip-warning-bg)',
  },
  {
    href: 'obra',
    title: 'Manual de obra',
    description: 'Informações sobre o processo e etapas da obra.',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M2 20h20M5 20V10l7-6 7 6v10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 20v-6h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    ),
    color: '#2F3A4A',
    bg: 'var(--color-chip-neutral-bg)',
  },
];

export default function ClienteProjectOverviewPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { data: stages } = trpc.clientPortal.listStages.useQuery({ projectId });

  const pendingApprovalCount = (stages ?? []).filter(
    (s) => s.status === 'done' && s.approval_status === 'pending',
  ).length;

  return (
    <div className="flex flex-col gap-8">
      {/* Banner: fases aguardando aprovação */}
      {pendingApprovalCount > 0 && (
        <div
          className="flex items-start gap-3 rounded-[var(--radius-lg)] p-4"
          style={{
            backgroundColor: 'var(--color-warning-100)',
            borderLeft: '3px solid var(--color-warning-500)',
          }}
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            style={{ backgroundColor: 'var(--color-warning-500)' }}
          >
            <svg viewBox="0 0 20 20" className="h-4.5 w-4.5" fill="none" style={{ color: '#fff' }}>
              <path
                d="M10 1.5L18.5 17H1.5L10 1.5z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M10 7.5v4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="10" cy="14" r="0.9" fill="currentColor" />
            </svg>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[14px] font-semibold" style={{ color: 'var(--color-warning-700)' }}>
              {pendingApprovalCount === 1
                ? 'Há 1 fase aguardando sua aprovação'
                : `Há ${pendingApprovalCount} fases aguardando sua aprovação`}
            </p>
            <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
              Revise e aprove para liberar as próximas etapas do projeto.
            </p>
          </div>
          <Link
            href={`/cliente/${projectId}/fases`}
            className="inline-flex shrink-0 items-center gap-1 self-center text-[13px] font-semibold transition-colors hover:opacity-80"
            style={{ color: 'var(--color-warning-700)' }}
          >
            Ver fases pendentes
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
              <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      )}

      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
            Visão geral
          </p>
        </div>
        <h1 className="font-[var(--font-display)] text-[28px] font-semibold leading-tight tracking-tight text-[var(--color-text-primary)]">
          Acompanhamento do projeto
        </h1>
        <p className="text-[14px] text-[var(--color-text-secondary)]">
          Explore as seções abaixo para ver materiais, registros, imagens e muito mais.
        </p>
      </header>

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {portalSections.map((section) => (
          <Link key={section.href} href={`/cliente/${projectId}/${section.href}`}>
            <div
              className="group relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]"
            >
              {/* Icon */}
              <div
                className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                style={{ backgroundColor: section.bg, color: section.color }}
              >
                {section.icon}
              </div>

              {/* Text */}
              <h3 className="mt-4 text-[16px] font-semibold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                {section.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                {section.description}
              </p>

              {/* Arrow */}
              <div className="absolute right-5 top-6 opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0 -translate-x-2">
                <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-text-tertiary)]" fill="none">
                  <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
