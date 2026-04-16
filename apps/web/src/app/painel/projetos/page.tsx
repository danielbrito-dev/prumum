'use client';

import Link from 'next/link';
import { Badge } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

function statusBadge(status: ProjectStatus) {
  const map: Record<ProjectStatus, { tone: 'neutral' | 'success' | 'warning' | 'info'; label: string }> = {
    draft: { tone: 'neutral', label: 'Rascunho' },
    active: { tone: 'success', label: 'Ativo' },
    paused: { tone: 'warning', label: 'Pausado' },
    completed: { tone: 'info', label: 'Concluído' },
    archived: { tone: 'neutral', label: 'Arquivado' },
  };
  return map[status] ?? { tone: 'neutral', label: status };
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Pill link that visually matches Button variant="primary".
 * Button does not support asChild/polymorphism, so we style the Link directly.
 */
function ButtonLink({
  href,
  children,
  variant = 'primary',
  size = 'md',
}: {
  href: string;
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md';
}) {
  const base =
    'inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-medium transition-colors duration-[var(--duration-fast)] ease-[var(--ease-standard)]';

  const variantClass =
    variant === 'primary'
      ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)] hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)]'
      : 'bg-[var(--color-bg-surface)] text-[var(--color-text-primary)] border border-[var(--color-border-default)] hover:bg-[var(--color-bg-surface-subtle)]';

  const sizeClass = size === 'sm' ? 'h-9 px-3 text-sm' : 'h-10 px-4 text-sm';

  return (
    <Link href={href} className={`${base} ${variantClass} ${sizeClass}`}>
      {children}
    </Link>
  );
}

export default function ProjetosPage() {
  const companiesQuery = trpc.companies.listMine.useQuery();
  const companyId = companiesQuery.data?.[0]?.id ?? null;

  const projectsQuery = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const isLoading = companiesQuery.isLoading || (!!companyId && projectsQuery.isLoading);
  const projects = projectsQuery.data ?? [];

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Page header */}
      <Reveal>
        <header className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <p className="technical-label">Projetos</p>
            <h1 className="font-[var(--font-display)] text-[32px] font-semibold leading-tight text-[var(--color-text-primary)]">
              Projetos do escritório
            </h1>
          </div>
          <ButtonLink href="/painel/projetos/novo">Novo projeto</ButtonLink>
        </header>
      </Reveal>

      {/* Loading state */}
      {isLoading && (
        <Reveal delay={80}>
          <div className="flex flex-col">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-between border-b border-[var(--color-border-default)] py-4"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                  <div className="h-3 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                </div>
                <div className="h-5 w-16 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
            ))}
          </div>
        </Reveal>
      )}

      {/* Empty state */}
      {!isLoading && projects.length === 0 && (
        <Reveal delay={80}>
          <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
            <p className="text-[var(--color-text-secondary)]">
              Nenhum projeto cadastrado ainda.
            </p>
            <ButtonLink href="/painel/projetos/novo" variant="secondary" size="sm">
              Criar primeiro projeto
            </ButtonLink>
          </div>
        </Reveal>
      )}

      {/* Projects list */}
      {!isLoading && projects.length > 0 && (
        <Reveal delay={80}>
          <div role="list" className="border-t border-[var(--color-border-default)]">
            {projects.map((project, index) => {
              const badge = statusBadge(project.status as ProjectStatus);
              return (
                <Reveal key={project.id} delay={index * 40} as="div">
                  <Link
                    href={`/painel/projetos/${project.id}`}
                    role="listitem"
                    className="flex items-center justify-between border-b border-[var(--color-border-default)] py-4 pl-0 transition-all duration-150 hover:pl-1"
                  >
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[15px] font-medium text-[var(--color-text-primary)]">
                        {project.name}
                      </span>
                      <span className="text-sm text-[var(--color-text-secondary)]">
                        {project.due_at ? `Entrega: ${formatDate(project.due_at)}` : 'Sem data de entrega'}
                      </span>
                    </div>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </Link>
                </Reveal>
              );
            })}
          </div>
        </Reveal>
      )}
    </div>
  );
}
