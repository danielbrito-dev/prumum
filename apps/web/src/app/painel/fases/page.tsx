'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Badge, Button, Input, Label, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

type ProjectStatus = 'draft' | 'active' | 'paused' | 'completed' | 'archived';

const STATUS_OPTIONS: { value: ProjectStatus; label: string }[] = [
  { value: 'draft', label: 'Rascunho' },
  { value: 'active', label: 'Ativo' },
  { value: 'paused', label: 'Pausado' },
  { value: 'completed', label: 'Concluído' },
  { value: 'archived', label: 'Arquivado' },
];

const STATUS_TONE: Record<ProjectStatus, 'neutral' | 'success' | 'warning' | 'info'> = {
  draft: 'neutral',
  active: 'success',
  paused: 'warning',
  completed: 'info',
  archived: 'neutral',
};

function statusLabel(value: ProjectStatus): string {
  return STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value;
}

function ErrorCard({ message }: { message: string }) {
  return (
    <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-error-200)] bg-[var(--color-error-100)] p-4">
      <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error-700)]" fill="none">
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
        <path d="M8 5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
      <p className="text-[13px] leading-[1.5] text-[var(--color-error-700)]">{message}</p>
    </div>
  );
}

export default function FasesPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formStatusOnEnter, setFormStatusOnEnter] = useState<ProjectStatus>('active');
  const [formIsVisibleToClient, setFormIsVisibleToClient] = useState(true);
  const [formFallbackStageId, setFormFallbackStageId] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const utils = trpc.useUtils();

  const { data: stages, isLoading } = trpc.companyStages.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const createStage = trpc.companyStages.create.useMutation({
    onSuccess: () => {
      utils.companyStages.list.invalidate();
      resetForm();
    },
    onError: (err) => setError(err.message),
  });

  const updateStage = trpc.companyStages.update.useMutation({
    onSuccess: () => {
      utils.companyStages.list.invalidate();
      resetForm();
    },
    onError: (err) => setError(err.message),
  });

  const deleteStage = trpc.companyStages.delete.useMutation({
    onSuccess: () => utils.companyStages.list.invalidate(),
  });

  function resetForm() {
    setCreating(false);
    setEditingId(null);
    setFormName('');
    setFormDescription('');
    setFormStatusOnEnter('active');
    setFormIsVisibleToClient(true);
    setFormFallbackStageId('');
    setError(null);
  }

  function handleEditStart(stage: NonNullable<typeof stages>[number]) {
    setCreating(false);
    setEditingId(stage.id);
    setFormName(stage.name);
    setFormDescription(stage.description ?? '');
    setFormStatusOnEnter(stage.project_status_on_enter as ProjectStatus);
    setFormIsVisibleToClient(stage.is_visible_to_client ?? true);
    setFormFallbackStageId(stage.client_fallback_stage_id ?? '');
    setError(null);
  }

  function handleSubmit() {
    if (!companyId) return;
    setError(null);
    if (!formName.trim()) {
      setError('O nome da fase é obrigatório.');
      return;
    }
    const fallbackId = formIsVisibleToClient ? null : (formFallbackStageId || null);
    if (editingId) {
      updateStage.mutate({
        id: editingId,
        companyId,
        name: formName.trim(),
        description: formDescription.trim() || null,
        projectStatusOnEnter: formStatusOnEnter,
        isVisibleToClient: formIsVisibleToClient,
        clientFallbackStageId: fallbackId,
      });
    } else {
      createStage.mutate({
        companyId,
        name: formName.trim(),
        description: formDescription.trim() || undefined,
        projectStatusOnEnter: formStatusOnEnter,
        isVisibleToClient: formIsVisibleToClient,
        clientFallbackStageId: fallbackId,
      });
    }
  }

  if (!companyId || isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[900px] flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <div className="h-3 w-20 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-8 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
        </div>
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      </div>
    );
  }

  const isFormOpen = creating || editingId !== null;
  const isSaving = createStage.isPending || updateStage.isPending;

  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-6">
      {/* Breadcrumb */}
      <Reveal>
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <li>
              <Link
                href="/painel/projetos"
                className="transition-colors hover:text-[var(--color-text-primary)]"
              >
                Projetos
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li className="text-[var(--color-text-secondary)]">Fases</li>
          </ol>
        </nav>
      </Reveal>

      <Reveal delay={20}>
        <header className="flex flex-col gap-1.5">
          <p className="technical-label">Fases</p>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            Fases
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Catálogo de fases reutilizáveis no cadastro de projetos.
          </p>
        </header>
      </Reveal>

      <Reveal delay={40}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
            <span>{stages?.length ?? 0} fase{(stages?.length ?? 0) !== 1 ? 's' : ''} no catálogo</span>
          </div>
          {!isFormOpen && (
            <Button onClick={() => { resetForm(); setCreating(true); }}>
              <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Nova fase
            </Button>
          )}
        </div>
      </Reveal>

      {/* Formulário de criação/edição */}
      {isFormOpen && (
        <Reveal delay={60}>
          <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                {editingId ? 'Editar fase' : 'Nova fase'}
              </span>
              <button
                type="button"
                onClick={resetForm}
                className="text-[13px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              >
                Cancelar
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="stage-name">Nome *</Label>
                <Input
                  id="stage-name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: Estudo preliminar"
                  autoFocus
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="stage-description">Descrição</Label>
                <Input
                  id="stage-description"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="stage-status-on-enter">
                Ao mover para esta fase, o projeto fica com status:
              </Label>
              <Select
                id="stage-status-on-enter"
                options={STATUS_OPTIONS}
                value={formStatusOnEnter}
                onChange={(v) => setFormStatusOnEnter(v as ProjectStatus)}
              />
            </div>

            {/* Visibilidade para o cliente */}
            <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-3">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formIsVisibleToClient}
                  onChange={(e) => setFormIsVisibleToClient(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[var(--color-border-default)] accent-[var(--color-brand-accent)]"
                />
                <div className="flex flex-col gap-0.5">
                  <span className="text-[13px] font-medium text-[var(--color-text-primary)]">
                    Visível para o cliente
                  </span>
                  <span className="text-[12px] text-[var(--color-text-tertiary)]">
                    Quando marcado, o cliente vê esta fase no portal dele.
                  </span>
                </div>
              </label>

              {!formIsVisibleToClient && (
                <div className="flex flex-col gap-2 border-t border-[var(--color-border-default)] pt-3">
                  <Label htmlFor="stage-fallback">
                    Qual fase mostrar para o cliente?
                  </Label>
                  <Select
                    id="stage-fallback"
                    value={formFallbackStageId}
                    onChange={setFormFallbackStageId}
                    placeholder="Selecione uma fase visível"
                    options={[
                      { value: '', label: 'Nenhuma (não mostrar fase)' },
                      ...(stages ?? [])
                        .filter((s) => s.id !== editingId && s.is_visible_to_client)
                        .map((s) => ({ value: s.id, label: s.name })),
                    ]}
                  />
                </div>
              )}
            </div>

            {error && <ErrorCard message={error} />}

            <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-4">
              <Button onClick={handleSubmit} disabled={isSaving}>
                {isSaving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Criar fase'}
              </Button>
            </div>
          </div>
        </Reveal>
      )}

      {/* Empty state */}
      {!isFormOpen && stages && stages.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-14 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhuma fase cadastrada ainda.</p>
          <Button onClick={() => { resetForm(); setCreating(true); }} variant="ghost">
            Criar primeira fase
          </Button>
        </div>
      )}

      {/* Lista */}
      {stages && stages.length > 0 && (
        <Reveal delay={80}>
          <div className="flex flex-col gap-1.5">
            {stages.map((stage) => (
              <div
                key={stage.id}
                className="flex flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-all duration-150 hover:border-[var(--color-border-strong)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]" style={{ backgroundColor: 'var(--color-chip-accent-bg)' }}>
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: 'var(--color-chip-accent-fg)' }}>
                      <path d="M2 4h12M2 8h12M2 12h8" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-medium text-[var(--color-text-primary)]">{stage.name}</span>
                      <Badge tone={STATUS_TONE[stage.project_status_on_enter as ProjectStatus] ?? 'neutral'}>
                        {statusLabel(stage.project_status_on_enter as ProjectStatus)}
                      </Badge>
                      {!stage.is_visible_to_client && (
                        <Badge tone="neutral">Interna</Badge>
                      )}
                    </div>
                    {stage.description && (
                      <span className="text-[12.5px] text-[var(--color-text-tertiary)]">{stage.description}</span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleEditStart(stage)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                    title="Editar"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <path d="M11.5 2.5l2 2M2 14l1-4L11.5 1.5l2 2L5 12l-4 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteStage.mutate({ id: stage.id, companyId })}
                    disabled={deleteStage.isPending}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)]"
                    title="Excluir"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      )}
    </div>
  );
}
