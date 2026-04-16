'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Badge } from '@prumum/ui';
import { Card, CardHeader, CardTitle, CardDescription } from '@prumum/ui';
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

const portalSections = [
  {
    href: 'portal/entregas',
    title: 'Entregas',
    description: 'Materiais e documentos do projeto',
  },
  {
    href: 'portal/diario',
    title: 'Diário',
    description: 'Registros cronológicos do projeto',
  },
  {
    href: 'portal/imagens',
    title: 'Imagens e 3D',
    description: 'Materiais visuais',
  },
  {
    href: 'portal/compras',
    title: 'Lista de compras',
    description: 'Listas de materiais e fornecedores',
  },
  {
    href: 'portal/manual-cliente',
    title: 'Manual do cliente',
    description: 'Orientações para o cliente',
  },
  {
    href: 'portal/manual-obra',
    title: 'Manual de obra',
    description: 'Orientações sobre a obra',
  },
];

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
        <Reveal>
          <div className="flex flex-col gap-2">
            <div className="h-3.5 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
            <div className="flex items-center gap-3">
              <div className="h-8 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="h-5 w-16 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          </div>
        </Reveal>
        <Reveal delay={80}>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)]"
              />
            ))}
          </div>
        </Reveal>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
        <Reveal>
          <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
            <p className="text-[var(--color-text-secondary)]">Projeto não encontrado.</p>
            <Link
              href="/painel/projetos"
              className="text-sm font-medium text-[var(--color-brand-primary)] hover:underline"
            >
              Voltar para projetos
            </Link>
          </div>
        </Reveal>
      </div>
    );
  }

  const badge = statusBadge(project.status as ProjectStatus);

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Breadcrumb */}
      <Reveal>
        <nav className="flex items-center gap-1.5 text-sm text-[var(--color-text-secondary)]">
          <Link
            href="/painel/projetos"
            className="hover:text-[var(--color-text-primary)] transition-colors duration-150"
          >
            Projetos
          </Link>
          <span>/</span>
          <span className="text-[var(--color-text-primary)]">{project.name}</span>
        </nav>
      </Reveal>

      {/* Page header */}
      <Reveal delay={40}>
        <header className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="font-[var(--font-display)] text-[32px] font-semibold leading-tight text-[var(--color-text-primary)]">
                {project.name}
              </h1>
              <Badge tone={badge.tone}>{badge.label}</Badge>
            </div>
            {(project.address_street || project.address_city) && (
              <div className="mt-2 flex items-center gap-2">
                <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0 text-[var(--color-text-tertiary)]" fill="none" aria-hidden="true">
                  <path d="M8 1.5a4.5 4.5 0 0 1 4.5 4.5c0 3.5-4.5 8.5-4.5 8.5S3.5 9.5 3.5 6A4.5 4.5 0 0 1 8 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                  <circle cx="8" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.2" />
                </svg>
                <span className="font-[var(--font-mono)] text-[9.5px] capitalize tracking-[0.04em] text-[var(--color-text-tertiary)]">
                  {[
                    project.address_street,
                    project.address_number,
                    project.address_neighborhood,
                    project.address_city,
                    project.address_zip,
                  ].filter(Boolean).join(', ')}
                  {project.address_state ? ` — ${project.address_state}` : ''}
                </span>
              </div>
            )}
            {client && (
              <div className="mt-1.5 flex items-center gap-2">
                <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0 text-[var(--color-text-tertiary)]" fill="none" aria-hidden="true">
                  <circle cx="8" cy="5.5" r="2.5" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M3 14c0-2.8 2.2-5 5-5s5 2.2 5 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
                <span className="font-[var(--font-mono)] text-[9.5px] capitalize tracking-[0.04em] text-[var(--color-text-tertiary)]">
                  {client.name}
                  {client.phone && (
                    <>
                      {' · '}
                      <svg viewBox="0 0 16 16" className="mb-px inline h-2.5 w-2.5 text-[var(--color-text-tertiary)]" fill="none" aria-hidden="true">
                        <path d="M6.5 3.5l-2-1.5a1 1 0 0 0-1.3.1L2 3.5C2 9 7 14 12.5 14l1.4-1.2a1 1 0 0 0 .1-1.3l-1.5-2a1 1 0 0 0-1.1-.3l-1.9.7a8 8 0 0 1-3.7-3.7l.7-1.9a1 1 0 0 0-.3-1.1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                      </svg>
                      {' '}{client.phone}
                    </>
                  )}
                </span>
              </div>
            )}
          </div>
          <Link
            href={`/painel/projetos/${id}/editar`}
            className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]"
          >
            Editar
          </Link>
        </header>
      </Reveal>

      {/* Portal section */}
      <Reveal delay={80}>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <p className="technical-label">Portal do cliente</p>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Organize entregas, registros e orientações que serão visíveis para o cliente neste projeto.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {portalSections.map((section, index) => (
              <Reveal key={section.href} delay={index * 40}>
                <Link href={`/painel/projetos/${id}/${section.href}`}>
                  <Card className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]">
                    <CardHeader>
                      <CardTitle>{section.title}</CardTitle>
                      <CardDescription>{section.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </Reveal>
    </div>
  );
}
