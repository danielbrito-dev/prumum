'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Badge } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

/* ── helpers ─────────────────────────────────────────────── */

type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

const STATUS_CONFIG: Record<ProjectStatus, { tone: 'neutral' | 'success' | 'warning' | 'info'; label: string }> = {
  draft: { tone: 'neutral', label: 'Rascunho' },
  active: { tone: 'success', label: 'Ativo' },
  paused: { tone: 'warning', label: 'Pausado' },
  completed: { tone: 'info', label: 'Concluído' },
  archived: { tone: 'neutral', label: 'Arquivado' },
};

function formatDate(iso: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

const portalSections = [
  {
    href: 'portal/entregas',
    title: 'Entregas',
    description: 'Materiais e documentos técnicos do projeto',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M6 2h8.5L19 6.5V22H6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M14 2v5h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: '#b54747',
    bg: '#fef3f2',
  },
  {
    href: 'portal/diario',
    title: 'Diário',
    description: 'Registros cronológicos e atualizações',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <rect x="3" y="4" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 10h18" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 2v4M16 2v4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M8 14h4M8 17h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: '#c46a4a',
    bg: '#fdf0ec',
  },
  {
    href: 'portal/imagens',
    title: 'Imagens e 3D',
    description: 'Fotos da obra e materiais visuais',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="8.5" cy="8.5" r="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M3 16l5-5 4 4 3-3 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    color: '#3b82f6',
    bg: '#eff8ff',
  },
  {
    href: 'portal/compras',
    title: 'Lista de compras',
    description: 'Materiais, fornecedores e especificações',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M3 6h18" stroke="currentColor" strokeWidth="1.5" />
        <path d="M16 10a4 4 0 0 1-8 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: '#2e7d5b',
    bg: '#ecfdf3',
  },
  {
    href: 'portal/manual-cliente',
    title: 'Manual do cliente',
    description: 'Orientações e guias para o cliente',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 7h8M8 11h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    color: '#c58a1c',
    bg: '#fff7e6',
  },
  {
    href: 'portal/manual-obra',
    title: 'Manual de obra',
    description: 'Processo, etapas e orientações da obra',
    icon: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
        <path d="M2 20h20M5 20V10l7-6 7 6v10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9 20v-6h6v6" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    ),
    color: '#2F3A4A',
    bg: '#f0f2f5',
  },
];

/* ── page ────────────────────────────────────────────────── */

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();

  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const projectsQuery = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const clientsQuery = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const isLoading = companiesQuery.isLoading || (!!companyId && projectsQuery.isLoading);
  const project = projectsQuery.data?.find((p) => p.id === id);
  const client = project ? clientsQuery.data?.find((c) => c.id === project.client_id) : null;

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
        <div className="flex flex-col gap-3">
          <div className="h-3.5 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-8 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
        </div>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-[var(--radius-xl)] border border-[var(--color-border-default)] p-6">
              <div className="h-12 w-12 rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="mt-4 h-5 w-2/3 rounded bg-[var(--color-bg-surface-subtle)]" />
              <div className="mt-2 h-3 w-full rounded bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: '#fef3f2' }}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: '#b54747' }}>
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
              <path d="M12 7v6M12 16v.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-[15px] text-[var(--color-text-secondary)]">Projeto não encontrado.</p>
          <Link href="/painel/projetos" className="text-[13px] font-medium text-[var(--color-brand-primary)] hover:underline">
            Voltar para projetos
          </Link>
        </div>
      </div>
    );
  }

  const badge = STATUS_CONFIG[project.status as ProjectStatus] ?? STATUS_CONFIG.draft;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Breadcrumb + Voltar */}
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <span className="max-w-[120px] truncate text-[var(--color-text-secondary)] sm:max-w-none">{project.name}</span>
          </nav>
          <Link
            href="/painel/projetos"
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Voltar
          </Link>
        </div>
      </Reveal>

      {/* Project header card */}
      <Reveal delay={40}>
        <div className="relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 sm:p-6 md:p-8">
          {/* Decorative glow */}
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 opacity-15"
            style={{ background: 'radial-gradient(circle, var(--color-brand-accent), transparent 70%)' }}
            aria-hidden="true"
          />
          <div className="relative flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <h1 className="min-w-0 truncate font-[var(--font-display)] text-[24px] font-semibold leading-tight tracking-tight text-[var(--color-text-primary)] sm:text-[28px]">
                  {project.name}
                </h1>
                <span className="shrink-0"><Badge tone={badge.tone}>{badge.label}</Badge></span>
              </div>

              {/* Info rows */}
              <div className="mt-4 flex flex-col gap-2">
                {(project.address_street || project.address_city) && (
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]" style={{ backgroundColor: '#eff8ff' }}>
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: '#3b82f6' }}>
                        <path d="M8 1.5a4.5 4.5 0 0 1 4.5 4.5c0 3.5-4.5 8.5-4.5 8.5S3.5 9.5 3.5 6A4.5 4.5 0 0 1 8 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                        <circle cx="8" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.2" />
                      </svg>
                    </div>
                    <span className="text-[12px] text-[var(--color-text-secondary)] sm:text-[13px]">
                      {[project.address_street, project.address_number, project.address_neighborhood, project.address_city].filter(Boolean).join(', ')}
                      {project.address_state ? ` — ${project.address_state}` : ''}
                    </span>
                  </div>
                )}

                {client && (
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]" style={{ backgroundColor: '#ecfdf3' }}>
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: '#2e7d5b' }}>
                        <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M3 14c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </div>
                    <span className="text-[13px] text-[var(--color-text-secondary)]">
                      {client.name}
                      {client.phone && <> · {client.phone}</>}
                    </span>
                  </div>
                )}

                {(project.started_at || project.due_at) && (
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]" style={{ backgroundColor: '#fff7e6' }}>
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: '#c58a1c' }}>
                        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M8 4.5v4l2.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <span className="text-[13px] text-[var(--color-text-secondary)]">
                      {project.started_at && <>Início: {formatDate(project.started_at)}</>}
                      {project.started_at && project.due_at && ' · '}
                      {project.due_at && <>Previsão: {formatDate(project.due_at)}</>}
                    </span>
                  </div>
                )}
              </div>
            </div>

            <Link
              href={`/painel/projetos/${id}/editar`}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                <path d="M11.5 2.5l2 2M2 14l1-4L11.5 1.5l2 2L5 12l-4 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Editar
            </Link>
          </div>
        </div>
      </Reveal>

      {/* Portal sections */}
      <Reveal delay={80}>
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--color-brand-accent)' }}>
              Portal do projeto
            </p>
            <span className="h-px flex-1 bg-[var(--color-border-default)]" />
          </div>

          <div className="grid gap-4 grid-cols-1 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
            {portalSections.map((section, index) => (
              <Reveal key={section.href} delay={100 + index * 30}>
                <Link href={`/painel/projetos/${id}/${section.href}`}>
                  <div className="group relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 transition-all duration-200 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]">
                    <div
                      className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] transition-transform duration-200 group-hover:scale-110"
                      style={{ backgroundColor: section.bg, color: section.color }}
                    >
                      {section.icon}
                    </div>

                    <h3 className="mt-4 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                      {section.title}
                    </h3>
                    <p className="mt-1 text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                      {section.description}
                    </p>

                    <div className="absolute right-5 top-6 opacity-0 transition-all duration-200 -translate-x-2 group-hover:translate-x-0 group-hover:opacity-100">
                      <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-text-tertiary)]" fill="none">
                        <path d="M6 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  );
}
