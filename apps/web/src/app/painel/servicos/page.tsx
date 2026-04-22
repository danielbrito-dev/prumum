'use client';

import { useState } from 'react';
import { Badge, Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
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

export default function ServicosPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: me } = trpc.auth.me.useQuery();
  const myMembership = me?.memberships?.find(
    (m) => (m.company as unknown as { id: string } | null)?.id === companyId && m.status === 'active',
  );
  const isOwner = myMembership?.role === 'owner' || myMembership?.role === 'admin';

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newDuration, setNewDuration] = useState('');
  const [error, setError] = useState<string | null>(null);

  const utils = trpc.useUtils();

  const { data: services, isLoading } = trpc.services.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const createService = trpc.services.create.useMutation({
    onSuccess: () => {
      utils.services.list.invalidate();
      setCreating(false);
      setNewName('');
      setNewCategory('');
      setNewDescription('');
      setNewPrice('');
      setNewDuration('');
      setError(null);
    },
    onError: (err) => setError(err.message),
  });

  const archiveService = trpc.services.archive.useMutation({
    onSuccess: () => utils.services.list.invalidate(),
  });

  const toggleServiceEnabled = trpc.services.toggleEnabled.useMutation({
    onSuccess: () => utils.services.list.invalidate(),
  });

  function handleCreate() {
    if (!companyId) return;
    setError(null);
    if (!newName.trim()) {
      setError('O nome do serviço é obrigatório.');
      return;
    }
    const price = newPrice.trim()
      ? parseFloat(newPrice.replace(/[^\d.,]/g, '').replace(',', '.'))
      : undefined;
    const duration = newDuration.trim() ? parseInt(newDuration, 10) : undefined;
    createService.mutate({
      companyId,
      name: newName.trim(),
      category: newCategory.trim() || undefined,
      description: newDescription.trim() || undefined,
      defaultPrice: price && !isNaN(price) ? price : undefined,
      defaultDurationDays: duration && !isNaN(duration) && duration > 0 ? duration : undefined,
    });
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

  // Agrupar por categoria
  const grouped = new Map<string, typeof services>();
  for (const svc of services ?? []) {
    const cat = svc.category ?? 'Outros';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(svc);
  }

  const totalServices = services?.length ?? 0;
  const enabledCount = (services ?? []).filter((s) => !s.disabled).length;

  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-6">
      <Reveal>
        <header className="flex flex-col gap-1.5">
          <p className="technical-label">Serviços</p>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            Serviços
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Catálogo de serviços oferecidos pelo escritório. Desmarque os que não se aplicam ao seu trabalho.
          </p>
        </header>
      </Reveal>

      <Reveal delay={40}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
            <Badge tone="neutral">{enabledCount} habilitados</Badge>
            <span className="text-[var(--color-text-tertiary)]">·</span>
            <span>{totalServices} no total</span>
          </div>
          {isOwner && !creating && (
            <Button onClick={() => setCreating(true)}>
              <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Novo serviço
            </Button>
          )}
        </div>
      </Reveal>

      {/* Formulário de criação */}
      {creating && (
        <Reveal delay={60}>
          <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">Novo serviço</span>
              <button
                type="button"
                onClick={() => { setCreating(false); setError(null); setNewName(''); setNewCategory(''); setNewDescription(''); setNewPrice(''); setNewDuration(''); }}
                className="text-[13px] font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
              >
                Cancelar
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="svc-name">Nome *</Label>
                <Input id="svc-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ex: Projeto de interiores" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="svc-category">Categoria</Label>
                <Input id="svc-category" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Ex: PROJETO" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="svc-description">Descrição</Label>
                <Input id="svc-description" value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="Opcional" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="svc-price">Preço padrão</Label>
                <Input id="svc-price" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="R$ 0,00" />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="svc-duration">Prazo padrão (dias)</Label>
                <Input id="svc-duration" type="number" min="1" value={newDuration} onChange={(e) => setNewDuration(e.target.value)} placeholder="Ex: 30" />
              </div>
            </div>

            {error && <ErrorCard message={error} />}

            <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-4">
              <Button onClick={handleCreate} disabled={createService.isPending}>
                {createService.isPending ? 'Salvando…' : 'Criar serviço'}
              </Button>
            </div>
          </div>
        </Reveal>
      )}

      {/* Empty state */}
      {!creating && services && services.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-14 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhum serviço cadastrado ainda.</p>
          {isOwner && (
            <Button onClick={() => setCreating(true)} variant="ghost">
              Criar primeiro serviço
            </Button>
          )}
        </div>
      )}

      {/* Lista agrupada */}
      {services && services.length > 0 && (
        <Reveal delay={80}>
          <div className="flex flex-col gap-6">
            {Array.from(grouped.entries()).map(([category, items]) => (
              <div key={category} className="flex flex-col gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">
                  {category}
                </span>
                <div className="flex flex-col gap-1.5">
                  {items?.map((svc) => {
                    const enabled = !svc.disabled;
                    return (
                      <div
                        key={svc.id}
                        className={`flex flex-col gap-1 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-all duration-150 hover:border-[var(--color-border-strong)] sm:flex-row sm:items-center sm:justify-between ${!enabled ? 'opacity-50' : ''}`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          {isOwner && (
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={(e) => toggleServiceEnabled.mutate({ serviceId: svc.id, companyId, enabled: e.target.checked })}
                              disabled={toggleServiceEnabled.isPending}
                              className="h-4 w-4 shrink-0 cursor-pointer rounded border-[var(--color-border-default)] accent-[var(--color-brand-accent)]"
                              title={enabled ? 'Desabilitar serviço' : 'Habilitar serviço'}
                            />
                          )}
                          <div className="flex min-w-0 flex-col gap-0.5">
                            <span className="text-[14px] font-medium text-[var(--color-text-primary)]">{svc.name}</span>
                            {svc.description && (
                              <span className="text-[12.5px] text-[var(--color-text-tertiary)]">{svc.description}</span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          {svc.default_duration_days != null && (
                            <span className="text-[12px] text-[var(--color-text-tertiary)]">
                              {svc.default_duration_days}d
                            </span>
                          )}
                          {svc.default_price != null && (
                            <span className="text-[13px] font-medium text-[var(--color-text-secondary)]">
                              {formatCurrency(svc.default_price)}
                            </span>
                          )}
                          {isOwner && !!svc.company_id && (
                            <button
                              type="button"
                              onClick={() => archiveService.mutate({ id: svc.id, companyId })}
                              disabled={archiveService.isPending}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)]"
                              title="Excluir"
                            >
                              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                                <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      )}
    </div>
  );
}
