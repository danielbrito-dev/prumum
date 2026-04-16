'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Badge, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

const STATUS_MAP: Record<ProjectStatus, { tone: 'neutral' | 'success' | 'warning' | 'info'; label: string }> = {
  draft: { tone: 'neutral', label: 'Rascunho' },
  active: { tone: 'success', label: 'Ativo' },
  paused: { tone: 'warning', label: 'Pausado' },
  completed: { tone: 'info', label: 'Concluído' },
  archived: { tone: 'neutral', label: 'Arquivado' },
};

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'draft', label: 'Rascunho' },
  { value: 'active', label: 'Ativo' },
  { value: 'paused', label: 'Pausado' },
  { value: 'completed', label: 'Concluído' },
  { value: 'archived', label: 'Arquivado' },
];

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function ButtonLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)]"
    >
      {children}
    </Link>
  );
}

export default function ProjetosPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: projects, isLoading: loadingProjects } = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: clients } = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  // Lookup de client_id → nome
  const clientMap = useMemo(() => {
    const map = new Map<string, string>();
    clients?.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [clients]);

  // Filtros
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const filtered = useMemo(() => {
    if (!projects) return [];
    let result = projects;

    if (statusFilter) {
      result = result.filter((p) => p.status === statusFilter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((p) => {
        const clientName = clientMap.get(p.client_id) ?? '';
        return (
          p.name.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q)
        );
      });
    }

    return result;
  }, [projects, statusFilter, search, clientMap]);

  const isLoading = !companyId || loadingProjects;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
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

      {/* Filtros */}
      {!isLoading && projects && projects.length > 0 && (
        <Reveal delay={40}>
          <div className="flex flex-wrap gap-3">
            <div className="flex-1" style={{ minWidth: '200px', maxWidth: '320px' }}>
              <Input
                placeholder="Buscar por projeto ou cliente…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div style={{ width: '180px' }}>
              <Select
                value={statusFilter}
                onChange={setStatusFilter}
                options={STATUS_FILTER_OPTIONS}
                placeholder="Todos os status"
              />
            </div>
          </div>
        </Reveal>
      )}

      {/* Loading */}
      {isLoading && (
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
      )}

      {/* Empty */}
      {!isLoading && projects && projects.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          <p className="text-[var(--color-text-secondary)]">
            Nenhum projeto cadastrado ainda.
          </p>
          <ButtonLink href="/painel/projetos/novo">Criar primeiro projeto</ButtonLink>
        </div>
      )}

      {/* Filtro sem resultados */}
      {!isLoading && projects && projects.length > 0 && filtered.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhum projeto encontrado com esses filtros.
          </p>
        </div>
      )}

      {/* Lista */}
      {!isLoading && filtered.length > 0 && (
        <div role="list" className="border-t border-[var(--color-border-default)]">
          {filtered.map((project) => {
            const badge = STATUS_MAP[project.status as ProjectStatus] ?? STATUS_MAP.draft;
            const clientName = clientMap.get(project.client_id) ?? '—';
            return (
              <Link
                key={project.id}
                href={`/painel/projetos/${project.id}`}
                role="listitem"
                className="flex items-center justify-between border-b border-[var(--color-border-default)] py-4 pl-0 transition-all duration-150 hover:pl-1"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-medium text-[var(--color-text-primary)]">
                    {project.name}
                  </span>
                  <span className="text-[13px] text-[var(--color-text-secondary)]">
                    {clientName}
                    {project.due_at ? ` · Prazo: ${formatDate(project.due_at)}` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                  <svg viewBox="0 0 12 12" className="h-3 w-3 text-[var(--color-text-tertiary)]" aria-hidden="true">
                    <path d="M4 2.5l3.5 3.5-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Contador */}
      {!isLoading && projects && projects.length > 0 && (
        <p className="text-[12px] text-[var(--color-text-tertiary)]">
          {filtered.length} de {projects.length} projeto{projects.length !== 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
}
