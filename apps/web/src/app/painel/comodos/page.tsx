'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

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

export default function ComodosPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const utils = trpc.useUtils();

  const { data: rooms, isLoading } = trpc.companyRooms.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const createRoom = trpc.companyRooms.create.useMutation({
    onSuccess: () => {
      utils.companyRooms.list.invalidate();
      resetForm();
    },
    onError: (err) => setError(err.message),
  });

  const updateRoom = trpc.companyRooms.update.useMutation({
    onSuccess: () => {
      utils.companyRooms.list.invalidate();
      resetForm();
    },
    onError: (err) => setError(err.message),
  });

  const deleteRoom = trpc.companyRooms.delete.useMutation({
    onSuccess: () => utils.companyRooms.list.invalidate(),
  });

  function resetForm() {
    setCreating(false);
    setEditingId(null);
    setFormName('');
    setFormDescription('');
    setError(null);
  }

  function handleEditStart(id: string, name: string, description: string | null) {
    setCreating(false);
    setEditingId(id);
    setFormName(name);
    setFormDescription(description ?? '');
    setError(null);
  }

  function handleSubmit() {
    if (!companyId) return;
    setError(null);
    if (!formName.trim()) {
      setError('O nome do cômodo é obrigatório.');
      return;
    }
    if (editingId) {
      updateRoom.mutate({
        id: editingId,
        companyId,
        name: formName.trim(),
        description: formDescription.trim() || null,
      });
    } else {
      createRoom.mutate({
        companyId,
        name: formName.trim(),
        description: formDescription.trim() || undefined,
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
  const isSaving = createRoom.isPending || updateRoom.isPending;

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
            <li className="text-[var(--color-text-secondary)]">Cômodos</li>
          </ol>
        </nav>
      </Reveal>

      <Reveal delay={20}>
        <header className="flex flex-col gap-1.5">
          <p className="technical-label">Cômodos</p>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            Cômodos
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Catálogo de cômodos reutilizáveis no cadastro de projetos.
          </p>
        </header>
      </Reveal>

      <Reveal delay={40}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
            <span>{rooms?.length ?? 0} cômodo{(rooms?.length ?? 0) !== 1 ? 's' : ''} no catálogo</span>
          </div>
          {!isFormOpen && (
            <Button onClick={() => { resetForm(); setCreating(true); }}>
              <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Novo cômodo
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
                {editingId ? 'Editar cômodo' : 'Novo cômodo'}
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
                <Label htmlFor="room-name">Nome *</Label>
                <Input
                  id="room-name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ex: Sala de estar"
                  autoFocus
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="room-description">Descrição</Label>
                <Input
                  id="room-description"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  placeholder="Opcional"
                />
              </div>
            </div>

            {error && <ErrorCard message={error} />}

            <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-4">
              <Button onClick={handleSubmit} disabled={isSaving}>
                {isSaving ? 'Salvando…' : editingId ? 'Salvar alterações' : 'Criar cômodo'}
              </Button>
            </div>
          </div>
        </Reveal>
      )}

      {/* Empty state */}
      {!isFormOpen && rooms && rooms.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-14 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhum cômodo cadastrado ainda.</p>
          <Button onClick={() => { resetForm(); setCreating(true); }} variant="ghost">
            Criar primeiro cômodo
          </Button>
        </div>
      )}

      {/* Lista */}
      {rooms && rooms.length > 0 && (
        <Reveal delay={80}>
          <div className="flex flex-col gap-1.5">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="flex flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-all duration-150 hover:border-[var(--color-border-strong)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)]" style={{ backgroundColor: 'var(--color-chip-info-bg)' }}>
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" style={{ color: 'var(--color-chip-info-fg)' }}>
                      <path d="M2 13h12M4 13V7l4-3 4 3v6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M7 13v-3h2v3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-[14px] font-medium text-[var(--color-text-primary)]">{room.name}</span>
                    {room.description && (
                      <span className="text-[12.5px] text-[var(--color-text-tertiary)]">{room.description}</span>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleEditStart(room.id, room.name, room.description)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
                    title="Editar"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <path d="M11.5 2.5l2 2M2 14l1-4L11.5 1.5l2 2L5 12l-4 1z" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteRoom.mutate({ id: room.id, companyId })}
                    disabled={deleteRoom.isPending}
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
