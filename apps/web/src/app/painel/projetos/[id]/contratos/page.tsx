'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { Badge, Button, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

/* ── helpers ─────────────────────────────────────────────── */

type ContractStatus = 'draft' | 'sent' | 'signed' | 'cancelled' | 'on_hold' | 'rescinded';

const STATUS_CONFIG: Record<ContractStatus, { tone: 'neutral' | 'success' | 'warning' | 'info' | 'error'; label: string }> = {
  draft: { tone: 'neutral', label: 'Rascunho' },
  sent: { tone: 'info', label: 'Enviado' },
  signed: { tone: 'success', label: 'Assinado' },
  cancelled: { tone: 'error', label: 'Cancelado' },
  on_hold: { tone: 'warning', label: 'Em espera' },
  rescinded: { tone: 'error', label: 'Rescindido' },
};

const statusFilterOptions = [
  { value: '', label: 'Todos' },
  { value: 'draft', label: 'Rascunho' },
  { value: 'sent', label: 'Enviado' },
  { value: 'signed', label: 'Assinado' },
  { value: 'on_hold', label: 'Em espera' },
  { value: 'cancelled', label: 'Cancelado' },
  { value: 'rescinded', label: 'Rescindido' },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

/* ── page ────────────────────────────────────────────────── */

export default function ContratosPage() {
  const { id } = useParams<{ id: string }>();

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: project } = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId, select: (list) => list.find((p) => p.id === id) },
  );

  const { data: contracts, isLoading: loadingContracts } = trpc.contracts.list.useQuery(
    { companyId: companyId!, projectId: id },
    { enabled: !!companyId },
  );

  const { data: templates } = trpc.contractTemplates.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: services } = trpc.services.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  const createContract = trpc.contracts.create.useMutation({
    onSuccess: (data) => {
      utils.contracts.list.invalidate();
      setShowNewForm(false);
      setViewingContract({ ...data, paused_at: null, pause_reason: null, max_pause_months: null });
    },
    onError: (err) => setCreateError(err.message),
  });

  const deleteContract = trpc.contracts.delete.useMutation({
    onSuccess: () => {
      utils.contracts.list.invalidate();
      setConfirmDelete(null);
    },
  });

  /* ── state ─────────────────────────────────────────────── */

  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [contractTitle, setContractTitle] = useState('');
  const [contractValue, setContractValue] = useState('');
  const [durationMonths, setDurationMonths] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [selectedServices, setSelectedServices] = useState<{ serviceId: string; customPrice?: number }[]>([]);
  const [createError, setCreateError] = useState<string | null>(null);
  const [viewingContract, setViewingContract] = useState<{ id: string; title: string; content: string; status: string; value: number | null; starts_at: string | null; expires_at: string | null; duration_months: number | null; paused_at: string | null; pause_reason: string | null; max_pause_months: number | null; created_at: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; title: string } | null>(null);

  const filtered = useMemo(() => {
    if (!contracts) return [];
    let result = [...contracts];
    if (statusFilter) result = result.filter((c) => c.status === statusFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((c) => c.title.toLowerCase().includes(q));
    }
    return result;
  }, [contracts, statusFilter, search]);

  const isLoading = !companyId || loadingContracts;

  /* ── criar contrato ────────────────────────────────────── */

  function handleCreate() {
    if (!companyId || !selectedTemplateId || !contractTitle.trim()) return;
    setCreateError(null);
    const val = contractValue.trim() ? parseFloat(contractValue.replace(/[^\d.,]/g, '').replace(',', '.')) : undefined;
    const dur = durationMonths ? parseInt(durationMonths, 10) : undefined;
    createContract.mutate({
      companyId,
      projectId: id,
      clientId: project!.client_id!,
      templateId: selectedTemplateId,
      title: contractTitle.trim(),
      value: val && !isNaN(val) ? val : undefined,
      durationMonths: dur && !isNaN(dur) ? dur : undefined,
      startsAt: startsAt || undefined,
      serviceIds: selectedServices.length > 0 ? selectedServices : undefined,
    });
  }

  /* ── visualizar / imprimir ─────────────────────────────── */

  if (viewingContract) {
    return <ContractView contract={viewingContract} onBack={() => setViewingContract(null)} projectId={id} />;
  }

  /* ── form de novo contrato ─────────────────────────────── */

  if (showNewForm) {
    const templateOptions = (templates ?? []).map((t) => ({ value: t.id, label: t.name }));

    return (
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-6">
        <Reveal>
          <div className="flex items-center justify-between">
            <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
              <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
              <span>/</span>
              <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{id.slice(0, 8)}</Link>
              <span>/</span>
              <Link href={`/painel/projetos/${id}/contratos`} className="hover:text-[var(--color-text-primary)]" onClick={(e) => { e.preventDefault(); setShowNewForm(false); }}>Contratos</Link>
              <span>/</span>
              <span className="text-[var(--color-text-secondary)]">Novo</span>
            </nav>
          </div>
        </Reveal>

        <Reveal delay={40}>
          <header className="flex flex-col gap-1.5">
            <p className="technical-label">Novo contrato</p>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
              Gerar contrato
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              Escolha um template e as variáveis serão preenchidas automaticamente.
            </p>
          </header>
        </Reveal>

        <Reveal delay={80}>
          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-medium text-[var(--color-text-primary)]">Template *</label>
              {templateOptions.length === 0 ? (
                <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] p-4 text-center">
                  <p className="text-[13px] text-[var(--color-text-secondary)]">
                    Nenhum template disponível.
                  </p>
                  <Link
                    href="/painel/configuracoes"
                    className="text-[13px] font-medium text-[var(--color-brand-accent)] hover:underline"
                  >
                    Criar template nas configurações
                  </Link>
                </div>
              ) : (
                <Select
                  value={selectedTemplateId}
                  onChange={setSelectedTemplateId}
                  options={templateOptions}
                  placeholder="Selecione um template"
                />
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-medium text-[var(--color-text-primary)]">Título do contrato *</label>
              <Input
                value={contractTitle}
                onChange={(e) => setContractTitle(e.target.value)}
                placeholder="Ex: Contrato de projeto executivo"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[13px] font-medium text-[var(--color-text-primary)]">
                Valor do contrato
                <span className="ml-1.5 text-[11px] font-normal text-[var(--color-text-tertiary)]">opcional</span>
              </label>
              <Input
                value={contractValue}
                onChange={(e) => setContractValue(e.target.value)}
                placeholder="R$ 0,00"
              />
            </div>

            {/* Duração + Início */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label className="text-[13px] font-medium text-[var(--color-text-primary)]">
                  Duração
                  <span className="ml-1.5 text-[11px] font-normal text-[var(--color-text-tertiary)]">opcional</span>
                </label>
                <Select
                  value={durationMonths}
                  onChange={setDurationMonths}
                  options={[
                    { value: '', label: 'Sem prazo definido' },
                    { value: '6', label: '6 meses' },
                    { value: '12', label: '12 meses' },
                    { value: '18', label: '18 meses' },
                    { value: '24', label: '24 meses' },
                  ]}
                  placeholder="Selecione a duração"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-[13px] font-medium text-[var(--color-text-primary)]">
                  Data de início
                  <span className="ml-1.5 text-[11px] font-normal text-[var(--color-text-tertiary)]">opcional</span>
                </label>
                <Input
                  type="date"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
            </div>

            {/* Serviços contratados */}
            {services && services.length > 0 && (
              <div className="flex flex-col gap-3">
                <label className="text-[13px] font-medium text-[var(--color-text-primary)]">
                  Serviços contratados
                  <span className="ml-1.5 text-[11px] font-normal text-[var(--color-text-tertiary)]">opcional</span>
                </label>
                <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
                  {(() => {
                    // Agrupar por categoria
                    const grouped: Record<string, typeof services> = {};
                    for (const svc of services) {
                      const cat = svc.category ?? 'GERAL';
                      if (!grouped[cat]) grouped[cat] = [];
                      grouped[cat]!.push(svc);
                    }
                    return Object.entries(grouped).map(([cat, items]) => (
                      <div key={cat} className="flex flex-col gap-2">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">{cat}</p>
                        {items.map((svc) => {
                          const isSelected = selectedServices.some((s) => s.serviceId === svc.id);
                          return (
                            <label key={svc.id} className="flex items-center gap-3 rounded-[var(--radius-md)] px-2 py-1.5 transition-colors hover:bg-[var(--color-bg-surface)]">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedServices((prev) => [...prev, { serviceId: svc.id }]);
                                  } else {
                                    setSelectedServices((prev) => prev.filter((s) => s.serviceId !== svc.id));
                                  }
                                }}
                                className="h-4 w-4 rounded border-[var(--color-border-default)] accent-[var(--color-brand-primary)]"
                              />
                              <span className="flex-1 text-[13px] text-[var(--color-text-primary)]">{svc.name}</span>
                              {svc.default_price != null && (
                                <span className="text-[12px] text-[var(--color-text-tertiary)]">
                                  {formatCurrency(svc.default_price)}
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    ));
                  })()}
                </div>
                {selectedServices.length > 0 && (
                  <p className="text-[12px] text-[var(--color-text-secondary)]">
                    {selectedServices.length} serviço{selectedServices.length !== 1 ? 's' : ''} selecionado{selectedServices.length !== 1 ? 's' : ''}
                  </p>
                )}
              </div>
            )}

            {createError && (
              <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-error-200)] bg-[var(--color-error-100)] p-4">
                <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error-700)]" fill="none">
                  <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M8 5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
                <p className="text-[13px] leading-[1.5] text-[var(--color-error-700)]">{createError}</p>
              </div>
            )}

            <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
              <Button
                onClick={handleCreate}
                disabled={createContract.isPending || !selectedTemplateId || !contractTitle.trim()}
              >
                {createContract.isPending ? 'Gerando…' : 'Gerar contrato'}
              </Button>
              <Button variant="ghost" onClick={() => setShowNewForm(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    );
  }

  /* ── lista de contratos ────────────────────────────────── */

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
            <span>/</span>
            <Link href={`/painel/projetos/${id}`} className="hover:text-[var(--color-text-primary)]">{id.slice(0, 8)}</Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Contratos</span>
          </nav>
          <Link
            href={`/painel/projetos/${id}`}
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
              <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Voltar
          </Link>
        </div>
      </Reveal>

      <Reveal delay={40}>
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <p className="technical-label">Contratos</p>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
              Contratos do projeto
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              Gere contratos a partir de templates com dados preenchidos automaticamente.
            </p>
          </div>
          <Button onClick={() => {
            setShowNewForm(true);
            setCreateError(null);
            // Pré-selecionar template padrão (is_default ou primeiro do sistema)
            const defaultTpl = templates?.find((t) => t.is_default) ?? templates?.[0];
            setSelectedTemplateId(defaultTpl?.id ?? '');
            setContractTitle('');
            setContractValue('');
            setDurationMonths('');
            setStartsAt('');
            setSelectedServices([]);
          }}>
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Novo contrato
          </Button>
        </header>
      </Reveal>

      {/* Filtros */}
      {!isLoading && contracts && contracts.length > 0 && (
        <Reveal delay={60}>
          <div className="flex flex-wrap gap-3">
            <div style={{ width: '180px' }}>
              <Select value={statusFilter} onChange={setStatusFilter} options={statusFilterOptions} placeholder="Todos" />
            </div>
            <div className="flex-1" style={{ minWidth: '200px', maxWidth: '320px' }}>
              <Input placeholder="Buscar por título…" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          </div>
        </Reveal>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4">
              <div className="flex flex-col gap-1.5">
                <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-3 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
              <div className="h-5 w-20 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && contracts && contracts.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: '#f0f2f5' }}>
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" style={{ color: '#5b6b7f' }}>
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M14 2v6h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhum contrato gerado ainda.</p>
          <Button onClick={() => setShowNewForm(true)}>Gerar primeiro contrato</Button>
        </div>
      )}

      {/* Sem resultados do filtro */}
      {!isLoading && contracts && contracts.length > 0 && filtered.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhum contrato encontrado com esses filtros.
          </p>
        </div>
      )}

      {/* Lista */}
      {!isLoading && filtered.length > 0 && (
        <div className="flex flex-col gap-2">
          {filtered.map((contract) => {
            const badge = STATUS_CONFIG[contract.status as ContractStatus] ?? STATUS_CONFIG.draft;
            return (
              <div
                key={contract.id}
                className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 transition-all duration-150 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)]"
                    style={{ backgroundColor: '#f0f2f5', color: '#5b6b7f' }}
                  >
                    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none">
                      <path d="M12 2H5.5A1.5 1.5 0 0 0 4 3.5v13A1.5 1.5 0 0 0 5.5 18h9a1.5 1.5 0 0 0 1.5-1.5V7l-4-5z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
                      <path d="M12 2v5h4" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-[15px] font-medium text-[var(--color-text-primary)]">
                      {contract.title}
                    </span>
                    <span className="text-[12.5px] text-[var(--color-text-tertiary)]">
                      {formatDate(contract.created_at)}
                      {contract.value != null && <> · {formatCurrency(contract.value)}</>}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone={badge.tone}>{badge.label}</Badge>
                  {contract.expires_at && (() => {
                    const today = new Date();
                    const expires = new Date(contract.expires_at + 'T12:00:00');
                    const diffDays = Math.ceil((expires.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                    if (diffDays < 0) {
                      return <Badge tone="error">Vencido há {Math.abs(diffDays)}d</Badge>;
                    }
                    if (diffDays <= 30) {
                      return <Badge tone="warning">Vence em {diffDays}d</Badge>;
                    }
                    return null;
                  })()}

                  {/* Visualizar */}
                  <ViewContractButton contractId={contract.id} companyId={companyId!} onView={setViewingContract} />

                  {/* Excluir (apenas draft) */}
                  {contract.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ id: contract.id, title: contract.title })}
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
      )}

      {/* Modal exclusão */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
          <div
            className="mx-4 w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]"
            style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-error-100)] text-[var(--color-error-700)]">
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                  <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div>
                <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
                  Excluir contrato
                </h3>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Tem certeza que deseja excluir o contrato &ldquo;{confirmDelete.title}&rdquo;? Esta ação não pode ser desfeita.
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(null)} disabled={deleteContract.isPending}>
                Cancelar
              </Button>
              <button
                type="button"
                onClick={() => deleteContract.mutate({ id: confirmDelete.id, companyId: companyId! })}
                disabled={deleteContract.isPending}
                className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-error-500)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--color-error-700)] disabled:opacity-40"
              >
                {deleteContract.isPending ? 'Excluindo…' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Botão visualizar (busca dados completos) ────────────── */

function ViewContractButton({
  contractId,
  companyId,
  onView,
}: {
  contractId: string;
  companyId: string;
  onView: (c: { id: string; title: string; content: string; status: string; value: number | null; starts_at: string | null; expires_at: string | null; duration_months: number | null; paused_at: string | null; pause_reason: string | null; max_pause_months: number | null; created_at: string }) => void;
}) {
  const [loading, setLoading] = useState(false);
  const utils = trpc.useUtils();

  async function handleClick() {
    setLoading(true);
    try {
      const data = await utils.contracts.get.fetch({ id: contractId, companyId });
      onView({
        id: data.id,
        title: data.title,
        content: data.content,
        status: data.status,
        value: data.value ? Number(data.value) : null,
        starts_at: data.starts_at ?? null,
        expires_at: data.expires_at ?? null,
        duration_months: data.duration_months ? Number(data.duration_months) : null,
        paused_at: (data as Record<string, unknown>).paused_at as string | null ?? null,
        pause_reason: (data as Record<string, unknown>).pause_reason as string | null ?? null,
        max_pause_months: (data as Record<string, unknown>).max_pause_months ? Number((data as Record<string, unknown>).max_pause_months) : null,
        created_at: data.created_at,
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
      title="Visualizar"
    >
      {loading ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none">
          <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
          <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
          <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      )}
    </button>
  );
}

/* ── Visualização do contrato + impressão ────────────────── */

function ContractView({
  contract,
  onBack,
  projectId,
}: {
  contract: { id: string; title: string; content: string; status: string; value: number | null; starts_at: string | null; expires_at: string | null; duration_months: number | null; paused_at: string | null; pause_reason: string | null; max_pause_months: number | null; created_at: string };
  onBack: () => void;
  projectId: string;
}) {
  const printRef = useRef<HTMLDivElement>(null);
  const badge = STATUS_CONFIG[contract.status as ContractStatus] ?? STATUS_CONFIG.draft;

  // Calcular dias até vencimento
  const expiryInfo = contract.expires_at ? (() => {
    const today = new Date();
    const expires = new Date(contract.expires_at + 'T12:00:00');
    const diffDays = Math.ceil((expires.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return { diffDays, expired: diffDays < 0 };
  })() : null;

  /* ── estado parcelas ───────────────────────────────────── */
  const [showAddInstallment, setShowAddInstallment] = useState(false);
  const [showBatchForm, setShowBatchForm] = useState(false);
  const [payingInstallment, setPayingInstallment] = useState<string | null>(null);
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0] as string);
  const [payMethod, setPayMethod] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [instDesc, setInstDesc] = useState('');
  const [instValue, setInstValue] = useState('');
  const [instDate, setInstDate] = useState('');
  const [batchTotal, setBatchTotal] = useState('');
  const [batchCount, setBatchCount] = useState('4');
  const [batchStart, setBatchStart] = useState('');
  const [batchInterval, setBatchInterval] = useState('30');

  /* ── estado pausa / rescisão ───────────────────────────── */
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [pauseReason, setPauseReason] = useState('');
  const [showRescindModal, setShowRescindModal] = useState(false);
  const [rescindGenPenalty, setRescindGenPenalty] = useState(true);

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: company } = trpc.companies.get.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: project } = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId, select: (list) => list.find((p) => p.id === projectId) },
  );

  const { data: clients } = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const client = project ? clients?.find((c) => c.id === project.client_id) : null;

  const { data: rooms } = trpc.projectRooms.list.useQuery(
    { projectId, companyId: companyId! },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  const { data: installments, isLoading: loadingInstallments } = trpc.contractInstallments.list.useQuery(
    { contractId: contract.id, companyId: companyId! },
    { enabled: !!companyId },
  );

  const createInstallment = trpc.contractInstallments.create.useMutation({
    onSuccess: () => {
      utils.contractInstallments.list.invalidate();
      setShowAddInstallment(false);
      setInstDesc('');
      setInstValue('');
      setInstDate('');
    },
  });

  const createBatchInstallment = trpc.contractInstallments.createBatch.useMutation({
    onSuccess: () => {
      utils.contractInstallments.list.invalidate();
      setShowBatchForm(false);
      setBatchTotal('');
      setBatchCount('4');
      setBatchStart('');
      setBatchInterval('30');
    },
  });

  const updateInstallment = trpc.contractInstallments.update.useMutation({
    onSuccess: () => utils.contractInstallments.list.invalidate(),
  });

  const deleteInstallment = trpc.contractInstallments.delete.useMutation({
    onSuccess: () => utils.contractInstallments.list.invalidate(),
  });

  const updateContract = trpc.contracts.update.useMutation({
    onSuccess: () => {
      utils.contracts.list.invalidate();
      utils.contracts.get.invalidate();
      setShowPauseModal(false);
      setPauseReason('');
      onBack();
    },
  });

  const rescindContract = trpc.contracts.rescind.useMutation({
    onSuccess: () => {
      utils.contracts.list.invalidate();
      utils.contracts.get.invalidate();
      utils.contractInstallments.list.invalidate();
      setShowRescindModal(false);
      onBack();
    },
  });

  function handleAddInstallment() {
    if (!companyId || !instDesc.trim() || !instDate) return;
    const val = parseFloat(instValue.replace(/[^\d.,]/g, '').replace(',', '.'));
    if (isNaN(val) || val <= 0) return;
    createInstallment.mutate({
      contractId: contract.id,
      companyId,
      description: instDesc.trim(),
      value: val,
      dueDate: instDate,
    });
  }

  function handleCreateBatch() {
    if (!companyId || !batchStart) return;
    const total = parseFloat(batchTotal.replace(/[^\d.,]/g, '').replace(',', '.'));
    const n = parseInt(batchCount, 10);
    const interval = parseInt(batchInterval, 10);
    if (isNaN(total) || total <= 0 || isNaN(n) || n < 1) return;
    createBatchInstallment.mutate({
      contractId: contract.id,
      companyId,
      totalValue: total,
      numberOfInstallments: n,
      startDate: batchStart,
      intervalDays: isNaN(interval) || interval < 1 ? 30 : interval,
    });
  }

  function openPayModal(id: string) {
    setPayingInstallment(id);
    setPayDate(new Date().toISOString().split('T')[0] as string);
    setPayMethod('');
    setPayNotes('');
  }

  function handleConfirmPay() {
    if (!companyId || !payingInstallment || !payMethod) return;
    updateInstallment.mutate(
      {
        id: payingInstallment,
        companyId,
        status: 'paid',
        paidAt: payDate,
        paymentMethod: payMethod,
        notes: payNotes.trim() || null,
      },
      { onSuccess: () => setPayingInstallment(null) },
    );
  }

  function installmentStatusBadge(inst: { status: string; is_overdue: boolean }) {
    if (inst.status === 'paid') return <Badge tone="success">Pago</Badge>;
    if (inst.status === 'cancelled') return <Badge tone="neutral">Cancelado</Badge>;
    if (inst.is_overdue) return <Badge tone="error">Vencido</Badge>;
    return <Badge tone="warning">Pendente</Badge>;
  }

  function handlePrint() {
    window.print();
  }

  // Extrair primeira linha como título do contrato (se for ALL CAPS)
  const lines = contract.content.split('\n');
  const firstLine = lines[0]?.trim() ?? '';
  const isFirstLineTitle = firstLine === firstLine.toUpperCase() && firstLine.length > 10;
  let contractBody = isFirstLineTitle ? lines.slice(1).join('\n').trim() : contract.content;

  // Remover bloco de assinaturas do texto (o componente já renderiza as estilizadas)
  // Detecta padrão: linhas de ___, seguidas por nomes e roles (Contratante/Contratada)
  contractBody = contractBody.replace(/\n{0,3}_{5,}[\s\S]*$/m, (match) => {
    // Só remove se parece bloco de assinatura (tem "Contratante" ou "Contratada")
    if (/contratante|contratada|arquiteto/i.test(match)) return '';
    return match;
  });

  return (
    <>
      {/* Print styles */}
      <style>{`
        @media print {
          /* Esconder TUDO menos o contrato */
          body * { visibility: hidden !important; }
          nav, aside, header, footer,
          [role="complementary"], [role="banner"],
          .no-print { display: none !important; }

          /* Reset body */
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
          }

          /* Contrato: visível, escala pra caber na folha */
          #contract-print,
          #contract-print * {
            visibility: visible !important;
          }
          #contract-print {
            display: block !important;
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            color: #1a1a1a !important;
            background: #fff !important;
            box-shadow: none !important;
            overflow: visible !important;
            z-index: 99999 !important;
          }

          /* Preservar cores do header e footer */
          #contract-print .contract-header-bg {
            background: #2F3A4A !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #contract-print .contract-accent {
            color: #C47A5A !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #contract-print .summary-card {
            border: 1px solid #e5e7eb !important;
            background: #f9fafb !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #contract-print .clause-header div:first-child {
            background: #2F3A4A !important;
            color: #fff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #contract-print .clause-header {
            border-color: #2F3A4A !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #contract-print .section-title {
            background: #fdf0ec !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          /* Evitar corte de cláusula entre páginas */
          #contract-print .clause-block {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          /* Linhas de assinatura visíveis na impressão */
          #contract-print .signature-line {
            border-top: 1px solid #1a1a1a !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #contract-print .summary-icon {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #contract-print .party-icon {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          @page {
            margin: 10mm 0 8mm 0;
            size: A4;
          }
          @page :first {
            margin-top: 0;
          }
        }
      `}</style>

      <div className="mx-auto flex w-full max-w-[800px] flex-col gap-6">
        {/* Navigation (não imprime) */}
        <div className="no-print">
          <Reveal>
            <div className="flex items-center justify-between">
              <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
                <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">Projetos</Link>
                <span>/</span>
                <Link href={`/painel/projetos/${projectId}`} className="hover:text-[var(--color-text-primary)]">{projectId.slice(0, 8)}</Link>
                <span>/</span>
                <button type="button" onClick={onBack} className="hover:text-[var(--color-text-primary)]">Contratos</button>
                <span>/</span>
                <span className="text-[var(--color-text-secondary)]">{contract.title}</span>
              </nav>
              <div className="flex items-center gap-2">
                <Badge tone={badge.tone}>{badge.label}</Badge>
                {expiryInfo && (
                  expiryInfo.expired
                    ? <Badge tone="error">Vencido há {Math.abs(expiryInfo.diffDays)} dias</Badge>
                    : expiryInfo.diffDays <= 30
                      ? <Badge tone="warning">Vence em {expiryInfo.diffDays} dias</Badge>
                      : <Badge tone="neutral">Vence em {expiryInfo.diffDays} dias</Badge>
                )}
                {/* Ações de status */}
                {contract.status === 'signed' && (
                  <Button variant="ghost" size="sm" onClick={() => setShowPauseModal(true)}>
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none">
                      <rect x="3" y="3" width="3.5" height="10" rx="0.8" stroke="currentColor" strokeWidth="1.2" />
                      <rect x="9.5" y="3" width="3.5" height="10" rx="0.8" stroke="currentColor" strokeWidth="1.2" />
                    </svg>
                    Pausar contrato
                  </Button>
                )}
                {contract.status === 'on_hold' && (
                  <Button
                    size="sm"
                    onClick={() => {
                      if (!companyId) return;
                      updateContract.mutate({ id: contract.id, companyId, status: 'signed' });
                    }}
                    disabled={updateContract.isPending}
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none">
                      <path d="M4 3l9 5-9 5V3z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                    {updateContract.isPending ? 'Retomando...' : 'Retomar contrato'}
                  </Button>
                )}
                {(contract.status === 'signed' || contract.status === 'on_hold') && (
                  <button
                    type="button"
                    onClick={() => setShowRescindModal(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-error-300)] bg-[var(--color-error-50)] px-3 text-[12px] font-medium text-[var(--color-error-700)] transition-colors hover:bg-[var(--color-error-100)]"
                  >
                    Rescindir
                  </button>
                )}
                <Button onClick={handlePrint}>
                  <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                    <path d="M4 6V1h8v5M4 12H2V7h12v5h-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    <rect x="4" y="10" width="8" height="5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                  </svg>
                  Imprimir
                </Button>
              </div>
            </div>
          </Reveal>

          {/* Info de pausa */}
          {contract.status === 'on_hold' && contract.paused_at && (
            <Reveal delay={20}>
              <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--color-warning-200)] bg-[var(--color-warning-50)] p-4">
                <div className="flex items-center gap-2">
                  <svg viewBox="0 0 16 16" className="h-4 w-4 text-[var(--color-warning-700)]" fill="none">
                    <rect x="3" y="3" width="3.5" height="10" rx="0.8" stroke="currentColor" strokeWidth="1.2" />
                    <rect x="9.5" y="3" width="3.5" height="10" rx="0.8" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                  <span className="text-[13px] font-semibold text-[var(--color-warning-700)]">
                    Contrato pausado desde {new Date(contract.paused_at + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
                  </span>
                </div>
                {contract.pause_reason && (
                  <p className="text-[13px] text-[var(--color-warning-700)]">
                    Motivo: {contract.pause_reason}
                  </p>
                )}
                {(() => {
                  const pausedDate = new Date(contract.paused_at + 'T12:00:00');
                  const daysPaused = Math.ceil((Date.now() - pausedDate.getTime()) / (1000 * 60 * 60 * 24));
                  const maxDays = (contract.max_pause_months ?? 5) * 30;
                  return (
                    <>
                      <p className="text-[12px] text-[var(--color-warning-600)]">
                        {daysPaused} dia{daysPaused !== 1 ? 's' : ''} em pausa
                      </p>
                      {daysPaused > maxDays && (
                        <div className="mt-1 flex items-start gap-2 rounded-[var(--radius-md)] border border-[var(--color-warning-300)] bg-[var(--color-warning-100)] p-3">
                          <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning-700)]" fill="none">
                            <path d="M8 1.5L1 14h14L8 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                            <path d="M8 6v4M8 12v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                          </svg>
                          <p className="text-[12px] font-medium text-[var(--color-warning-700)]">
                            Contrato pausado ha {daysPaused} dias. Apos {contract.max_pause_months ?? 5} meses e necessario reajuste.
                          </p>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </Reveal>
          )}
        </div>

        {/* Contrato imprimível */}
        <Reveal delay={40}>
          <div
            id="contract-print"
            ref={printRef}
            className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)]"
          >
            {/* ── HEADER: título + branding ─────────────────── */}
            <div className="contract-header-bg relative overflow-hidden bg-[var(--color-brand-primary)] px-6 py-8 sm:px-10 sm:py-10">
              {/* Decorativo */}
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full opacity-10" style={{ background: 'var(--color-brand-accent)' }} />
              <div className="pointer-events-none absolute -left-8 bottom-0 h-24 w-24 rounded-full opacity-10" style={{ background: 'var(--color-brand-accent)' }} />

              <div className="relative">
                {company && (
                  <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-white/60">
                    {company.name}
                  </p>
                )}
                <h2 className="mt-2 font-[var(--font-display)] text-[22px] font-bold leading-tight text-white sm:text-[26px]">
                  {isFirstLineTitle ? firstLine : contract.title}
                </h2>
                {isFirstLineTitle && (
                  <p className="contract-accent mt-1.5 text-[13px] font-medium" style={{ color: 'var(--color-brand-accent)' }}>
                    {contract.title}
                  </p>
                )}
              </div>
            </div>

            {/* ── PARTES: Contratada | Contratante ──────────── */}
            <div className="grid grid-cols-1 gap-px border-b border-[var(--color-border-default)] bg-[var(--color-border-default)] sm:grid-cols-2">
              {/* Contratada (escritório) */}
              <div className="flex flex-col gap-2 bg-[var(--color-bg-surface)] p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <div className="party-icon flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-brand-primary)]">
                    <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 text-white" fill="none">
                      <path d="M2 12h10M4 12V6l3-2.5L10 6v6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M6 12V9h2v3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">Contratada</span>
                </div>
                {company && (
                  <>
                    <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">{company.name}</p>
                    {company.cnpj && <p className="text-[12px] text-[var(--color-text-secondary)]">CNPJ: {company.cnpj}</p>}
                    {(company.address_street || company.address_city) && (
                      <p className="text-[12px] text-[var(--color-text-tertiary)]">
                        {[company.address_street, company.address_number, company.address_neighborhood, company.address_city, company.address_state].filter(Boolean).join(', ')}
                        {company.address_zip && ` — CEP: ${company.address_zip}`}
                      </p>
                    )}
                    {(company.phone || company.email) && (
                      <p className="text-[12px] text-[var(--color-text-tertiary)]">
                        {[company.phone, company.email].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </>
                )}
              </div>

              {/* Contratante (cliente) */}
              <div className="flex flex-col gap-2 bg-[var(--color-bg-surface)] p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <div className="party-icon flex h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: 'var(--color-brand-accent)' }}>
                    <svg viewBox="0 0 14 14" className="h-3.5 w-3.5 text-white" fill="none">
                      <circle cx="7" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M2.5 13c0-2.5 2-4.5 4.5-4.5s4.5 2 4.5 4.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">Contratante</span>
                </div>
                {client ? (
                  <>
                    <p className="text-[14px] font-semibold text-[var(--color-text-primary)]">{client.name}</p>
                    {client.document && <p className="text-[12px] text-[var(--color-text-secondary)]">CPF: {client.document}</p>}
                    {(client.billing_street || client.billing_city) && (
                      <p className="text-[12px] text-[var(--color-text-tertiary)]">
                        {[client.billing_street, client.billing_number, client.billing_neighborhood, client.billing_city, client.billing_state].filter(Boolean).join(', ')}
                        {client.billing_zip && ` — CEP: ${client.billing_zip}`}
                      </p>
                    )}
                    {(client.phone || client.email) && (
                      <p className="text-[12px] text-[var(--color-text-tertiary)]">
                        {[client.phone, client.email].filter(Boolean).join(' · ')}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-[13px] text-[var(--color-text-tertiary)]">Cliente do projeto</p>
                )}
              </div>
            </div>

            {/* ── RESUMO: cards Q&A com ícones ──────────────── */}
            <div className="border-b border-[var(--color-border-default)] px-6 py-6 sm:px-10">
              <p className="mb-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-tertiary)]">
                Resumo do contrato
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {/* Projeto */}
                {project && (
                  <div className="summary-card flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
                    <div className="summary-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)]" style={{ backgroundColor: '#eff8ff', color: '#3b82f6' }}>
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                        <path d="M8 1.5a4.5 4.5 0 0 1 4.5 4.5c0 3.5-4.5 8.5-4.5 8.5S3.5 9.5 3.5 6A4.5 4.5 0 0 1 8 1.5z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                        <circle cx="8" cy="6" r="1.5" stroke="currentColor" strokeWidth="1.2" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--color-brand-accent)' }}>Projeto</p>
                      <p className="mt-0.5 text-[13px] font-medium text-[var(--color-text-primary)]">{project.name}</p>
                      {project.address_street && (
                        <p className="mt-0.5 text-[11.5px] text-[var(--color-text-tertiary)]">
                          {[project.address_street, project.address_number, project.address_city].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Valor */}
                {contract.value != null && (
                  <div className="summary-card flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
                    <div className="summary-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)]" style={{ backgroundColor: '#ecfdf3', color: '#2e7d5b' }}>
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M8 4.5v7M6 6.5c0-.8.9-1.5 2-1.5s2 .7 2 1.5-.9 1.5-2 1.5-2 .7-2 1.5.9 1.5 2 1.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--color-brand-accent)' }}>Valor</p>
                      <p className="mt-0.5 text-[13px] font-medium text-[var(--color-text-primary)]">{formatCurrency(contract.value)}</p>
                    </div>
                  </div>
                )}

                {/* Data */}
                <div className="summary-card flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
                  <div className="summary-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)]" style={{ backgroundColor: '#fff7e6', color: '#c58a1c' }}>
                    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                      <rect x="2" y="3" width="12" height="11" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M2 6.5h12M5 1.5v3M11 1.5v3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--color-brand-accent)' }}>Data</p>
                    <p className="mt-0.5 text-[13px] font-medium text-[var(--color-text-primary)]">{formatDate(contract.created_at)}</p>
                  </div>
                </div>

                {/* Duração */}
                {contract.duration_months != null && (
                  <div className="summary-card flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
                    <div className="summary-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)]" style={{ backgroundColor: '#f0f4ff', color: '#6366f1' }}>
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
                        <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--color-brand-accent)' }}>Duração</p>
                      <p className="mt-0.5 text-[13px] font-medium text-[var(--color-text-primary)]">{contract.duration_months} meses</p>
                      {contract.starts_at && contract.expires_at && (
                        <p className="mt-0.5 text-[11.5px] text-[var(--color-text-tertiary)]">
                          {formatDate(contract.starts_at)} — {formatDate(contract.expires_at)}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Ambientes */}
                {rooms && rooms.length > 0 && (
                  <div className="summary-card flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
                    <div className="summary-icon flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)]" style={{ backgroundColor: '#f0f2f5', color: '#5b6b7f' }}>
                      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                        <path d="M2 13h12M4 13V7l4-3 4 3v6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                        <path d="M7 13v-3h2v3" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em]" style={{ color: 'var(--color-brand-accent)' }}>Ambientes</p>
                      <p className="mt-0.5 text-[13px] font-medium text-[var(--color-text-primary)]">{rooms.map((r) => r.name).join(', ')}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ── CORPO: texto jurídico com embelezamento ──── */}
            <div className="px-6 py-8 sm:px-10">
              <div className="text-[13.5px] leading-[1.85] text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-body)' }}>
                {(() => {
                  const lines = contractBody.split('\n');
                  const elements: React.ReactNode[] = [];
                  let clauseIndex = 0;

                  for (let i = 0; i < lines.length; i++) {
                    const trimmed = lines[i]!.trim();
                    if (!trimmed) { elements.push(<div key={i} className="h-3" />); continue; }

                    // Headers de cláusula (CLÁUSULA X — TITULO ou ALL CAPS com > 15 chars)
                    const isClauseHeader = /^CL[ÁA]USULA/i.test(trimmed) ||
                      (trimmed === trimmed.toUpperCase() && trimmed.length > 15 && /[A-ZÀ-Ú]/.test(trimmed));

                    if (isClauseHeader) {
                      clauseIndex++;
                      const numMatch = trimmed.match(/^CL[ÁA]USULA\s+([\w]+)/i);
                      const clauseNum = numMatch?.[1] ?? String(clauseIndex);

                      // Coletar linhas do conteúdo da cláusula (até próximo header ou fim)
                      const clauseLines: string[] = [];
                      let j = i + 1;
                      while (j < lines.length) {
                        const next = lines[j]!.trim();
                        if (!next) { clauseLines.push(''); j++; continue; }
                        const nextIsClause = /^CL[ÁA]USULA/i.test(next) ||
                          (next === next.toUpperCase() && next.length > 15 && /[A-ZÀ-Ú]/.test(next));
                        if (nextIsClause) break;
                        clauseLines.push(next);
                        j++;
                      }

                      elements.push(
                        <div key={i} className="clause-block mt-6" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
                          <div className="clause-header mb-3 flex items-center gap-3">
                            <div
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[12px] font-bold text-white"
                              style={{ backgroundColor: 'var(--color-brand-primary)' }}
                            >
                              {clauseNum.length <= 3 ? clauseNum : clauseIndex}
                            </div>
                            <div className="flex-1 border-b-2 border-[var(--color-brand-primary)] pb-1">
                              <p className="text-[13px] font-bold uppercase tracking-[0.04em] text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-display)' }}>
                                {trimmed}
                              </p>
                            </div>
                          </div>
                          {clauseLines.map((cl, ci) => {
                            if (!cl) return <div key={`${i}-${ci}`} className="h-3" />;
                            const subMatch = cl.match(/^(\d+\.\d+\.?\d*\.?\s*)/);
                            if (subMatch) {
                              return (
                                <div key={`${i}-${ci}`} className="mt-2 mb-1 flex gap-2">
                                  <span className="mt-0.5 shrink-0 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[11px] font-bold" style={{ backgroundColor: 'color-mix(in oklab, var(--color-brand-primary) 10%, var(--color-bg-surface))', color: 'var(--color-brand-primary)' }}>
                                    {subMatch[1]!.trim()}
                                  </span>
                                  <p className="text-[13.5px] leading-[1.85] text-[var(--color-text-secondary)]">{cl.replace(subMatch[1]!, '')}</p>
                                </div>
                              );
                            }
                            if (/^[•●\-\*]\s/.test(cl)) {
                              return (
                                <div key={`${i}-${ci}`} className="ml-6 flex items-start gap-2.5 py-0.5">
                                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: 'var(--color-brand-accent)' }} />
                                  <p className="text-[13px] leading-[1.75] text-[var(--color-text-secondary)]">{cl.replace(/^[•●\-\*]\s*/, '')}</p>
                                </div>
                              );
                            }
                            return <p key={`${i}-${ci}`} className="text-[13.5px] leading-[1.85] text-[var(--color-text-secondary)]">{cl}</p>;
                          })}
                        </div>
                      );
                      i = j - 1; // pular linhas já consumidas
                      continue;
                    }

                    // Seções com título (OBJETIVO CONTRATUAL:, PROJETO DE REFORMA:, etc.)
                    const isSectionTitle = trimmed === trimmed.toUpperCase() && trimmed.length > 5 && trimmed.length <= 60 && /[A-ZÀ-Ú]/.test(trimmed) && !isClauseHeader;
                    if (isSectionTitle) {
                      elements.push(
                        <div key={i} className="section-title mt-6 mb-2 rounded-[var(--radius-md)] px-4 py-2.5" style={{ backgroundColor: 'color-mix(in oklab, var(--color-brand-accent) 10%, var(--color-bg-surface))' }}>
                          <p className="text-[12px] font-bold uppercase tracking-[0.08em]" style={{ color: 'var(--color-brand-accent)', fontFamily: 'var(--font-display)' }}>
                            {trimmed}
                          </p>
                        </div>
                      );
                      continue;
                    }

                    // Sub-itens (1.1., 2.1., 4.1.1., etc.)
                    const subItemMatch = trimmed.match(/^(\d+\.\d+\.?\d*\.?\s*)/);
                    if (subItemMatch) {
                      elements.push(
                        <div key={i} className="mt-2.5 mb-1 flex gap-2">
                          <span
                            className="mt-0.5 shrink-0 rounded-[var(--radius-sm)] px-1.5 py-0.5 text-[11px] font-bold"
                            style={{ backgroundColor: 'color-mix(in oklab, var(--color-brand-primary) 10%, var(--color-bg-surface))', color: 'var(--color-brand-primary)' }}
                          >
                            {subItemMatch[1]!.trim()}
                          </span>
                          <p className="text-[13.5px] leading-[1.85] text-[var(--color-text-secondary)]">
                            {trimmed.replace(subItemMatch[1]!, '')}
                          </p>
                        </div>
                      );
                      continue;
                    }

                    // Bullet points
                    if (/^[•●\-\*]\s/.test(trimmed)) {
                      elements.push(
                        <div key={i} className="ml-6 flex items-start gap-2.5 py-0.5">
                          <span
                            className="mt-2 h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: 'var(--color-brand-accent)' }}
                          />
                          <p className="text-[13px] leading-[1.75] text-[var(--color-text-secondary)]">
                            {trimmed.replace(/^[•●\-\*]\s*/, '')}
                          </p>
                        </div>
                      );
                      continue;
                    }

                    // Linhas de assinatura (____________)
                    if (/^_{5,}$/.test(trimmed)) {
                      elements.push(
                        <div key={i} className="mt-10 mb-1 h-px w-48 bg-[var(--color-text-primary)]" />
                      );
                      continue;
                    }

                    // Texto normal
                    elements.push(
                      <p key={i} className="text-[13.5px] leading-[1.85] text-[var(--color-text-secondary)]">
                        {trimmed}
                      </p>
                    );
                  }
                  return elements;
                })()}
              </div>
            </div>

            {/* ── ASSINATURAS ───────────────────────────────── */}
            <div className="border-t border-[var(--color-border-default)] px-6 py-10 sm:px-10" style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}>
              <div className="grid grid-cols-1 gap-10 sm:grid-cols-2">
                {/* Contratante */}
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="h-20" />
                  <div className="signature-line h-0 w-full border-t border-[var(--color-text-primary)]" />
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">{client?.name ?? 'Contratante'}</p>
                    {client?.document && <p className="text-[11px] text-[var(--color-text-tertiary)]">CPF: {client.document}</p>}
                  </div>
                </div>
                {/* Contratada */}
                <div className="flex flex-col items-center gap-3 text-center">
                  <div className="h-20" />
                  <div className="signature-line h-0 w-full border-t border-[var(--color-text-primary)]" />
                  <div>
                    <p className="text-[13px] font-semibold text-[var(--color-text-primary)]">{company?.name ?? 'Contratada'}</p>
                    {company?.cnpj && <p className="text-[11px] text-[var(--color-text-tertiary)]">CNPJ: {company.cnpj}</p>}
                  </div>
                </div>
              </div>
            </div>

            {/* ── FOOTER ───────────────────────────────────── */}
            {company && (
              <div className="contract-header-bg flex items-center justify-between bg-[var(--color-brand-primary)] px-6 py-3 sm:px-10">
                <p className="text-[10px] text-white/50">
                  {[company.phone, company.email].filter(Boolean).join(' · ')}
                </p>
                <p className="text-[10px] font-medium text-white/60">{company.name}</p>
              </div>
            )}
          </div>
        </Reveal>

        {/* ── PARCELAS / CONTAS A RECEBER ─────────────────── */}
        <div className="no-print flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
              Parcelas / Contas a receber
            </h2>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => { setShowBatchForm((v) => !v); setShowAddInstallment(false); }}
              >
                Dividir em parcelas
              </Button>
              <Button
                size="sm"
                onClick={() => { setShowAddInstallment((v) => !v); setShowBatchForm(false); }}
              >
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none">
                  <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                Parcela
              </Button>
            </div>
          </div>

          {/* Formulário: dividir em parcelas */}
          {showBatchForm && (
            <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
              <span className="text-[13px] font-semibold text-[var(--color-text-primary)]">Dividir em parcelas</span>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Valor total *</label>
                  <Input
                    value={batchTotal}
                    onChange={(e) => setBatchTotal(e.target.value)}
                    placeholder="R$ 0,00"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Nº de parcelas</label>
                  <Input
                    type="number"
                    min="1"
                    value={batchCount}
                    onChange={(e) => setBatchCount(e.target.value)}
                    placeholder="4"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Data inicial *</label>
                  <Input
                    type="date"
                    value={batchStart}
                    onChange={(e) => setBatchStart(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Intervalo (dias)</label>
                  <Input
                    type="number"
                    min="1"
                    value={batchInterval}
                    onChange={(e) => setBatchInterval(e.target.value)}
                    placeholder="30"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={handleCreateBatch}
                  disabled={createBatchInstallment.isPending || !batchTotal || !batchStart}
                >
                  {createBatchInstallment.isPending ? 'Gerando…' : 'Gerar parcelas'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowBatchForm(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {/* Formulário: parcela individual */}
          {showAddInstallment && (
            <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
              <span className="text-[13px] font-semibold text-[var(--color-text-primary)]">Nova parcela</span>
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="flex flex-col gap-1.5 sm:col-span-1">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Descrição *</label>
                  <Input
                    value={instDesc}
                    onChange={(e) => setInstDesc(e.target.value)}
                    placeholder="Ex: Sinal"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Valor *</label>
                  <Input
                    value={instValue}
                    onChange={(e) => setInstValue(e.target.value)}
                    placeholder="R$ 0,00"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Vencimento *</label>
                  <Input
                    type="date"
                    value={instDate}
                    onChange={(e) => setInstDate(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={handleAddInstallment}
                  disabled={createInstallment.isPending || !instDesc.trim() || !instValue || !instDate}
                >
                  {createInstallment.isPending ? 'Salvando…' : 'Adicionar'}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setShowAddInstallment(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {/* Loading */}
          {loadingInstallments && (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loadingInstallments && installments && installments.length === 0 && (
            <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-10 text-center">
              <p className="text-[13px] text-[var(--color-text-secondary)]">
                Nenhuma parcela cadastrada. Use &ldquo;Dividir em parcelas&rdquo; para gerar automaticamente.
              </p>
            </div>
          )}

          {/* Lista de parcelas */}
          {!loadingInstallments && installments && installments.length > 0 && (
            <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)]">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)]">
                    <th className="px-4 py-2.5 text-left font-medium text-[var(--color-text-tertiary)]">Descrição</th>
                    <th className="px-4 py-2.5 text-left font-medium text-[var(--color-text-tertiary)]">Vencimento</th>
                    <th className="px-4 py-2.5 text-right font-medium text-[var(--color-text-tertiary)]">Valor</th>
                    <th className="px-4 py-2.5 text-left font-medium text-[var(--color-text-tertiary)]">Status</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {installments.map((inst) => (
                    <tr key={inst.id} className="border-b border-[var(--color-border-default)] last:border-b-0">
                      <td className="px-4 py-3 text-[var(--color-text-primary)]">{inst.description}</td>
                      <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                        {new Date(inst.due_date + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3 text-right font-medium text-[var(--color-text-primary)]">
                        {formatCurrency(inst.value)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          {installmentStatusBadge(inst)}
                          {inst.status === 'paid' && inst.paid_at && (
                            <span className="text-[11px] text-[var(--color-text-tertiary)]">
                              {new Date(inst.paid_at + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                              {inst.payment_method && ` · ${inst.payment_method}`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {inst.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => openPayModal(inst.id)}
                              className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-success-300)] bg-[var(--color-success-50)] px-2.5 text-[11px] font-medium text-[var(--color-success-700)] transition-colors hover:bg-[var(--color-success-100)]"
                            >
                              Pagar
                            </button>
                          )}
                          {inst.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => deleteInstallment.mutate({ id: inst.id, companyId: companyId! })}
                              disabled={deleteInstallment.isPending}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)] disabled:opacity-50"
                              title="Excluir"
                            >
                              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                              </svg>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)]">
                    <td colSpan={2} className="px-4 py-2.5 text-[12px] text-[var(--color-text-tertiary)]">
                      {installments.filter((i) => i.status === 'paid').length} de {installments.length} paga{installments.filter((i) => i.status === 'paid').length !== 1 ? 's' : ''}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[13px] font-semibold text-[var(--color-text-primary)]">
                      Total: {formatCurrency(installments.reduce((sum, i) => sum + i.value, 0))}
                    </td>
                    <td colSpan={2} />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* ── ADITIVOS CONTRATUAIS ─────────────────────── */}
        <AddendaSection contractId={contract.id} companyId={companyId} />

        {/* Modal de pausa */}
        {showPauseModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
            <div
              className="mx-4 w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]"
              style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-warning-100)] text-[var(--color-warning-700)]">
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                    <rect x="3" y="3" width="3.5" height="10" rx="0.8" stroke="currentColor" strokeWidth="1.2" />
                    <rect x="9.5" y="3" width="3.5" height="10" rx="0.8" stroke="currentColor" strokeWidth="1.2" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
                    Pausar contrato
                  </h3>
                  <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
                    O projeto sera marcado como pausado.
                  </p>
                </div>
              </div>
              <div className="mt-5 flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                    Motivo da pausa
                    <span className="ml-1.5 text-[11px] font-normal text-[var(--color-text-tertiary)]">opcional</span>
                  </label>
                  <textarea
                    value={pauseReason}
                    onChange={(e) => setPauseReason(e.target.value)}
                    placeholder="Ex: Cliente solicitou pausa por viagem..."
                    rows={3}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2 text-[13px] text-[var(--color-text-primary)] outline-none transition-colors placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)]"
                  />
                </div>
              </div>
              <div className="mt-6 flex items-center justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => { setShowPauseModal(false); setPauseReason(''); }} disabled={updateContract.isPending}>
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    if (!companyId) return;
                    updateContract.mutate({
                      id: contract.id,
                      companyId,
                      status: 'on_hold',
                      pauseReason: pauseReason.trim() || undefined,
                    });
                  }}
                  disabled={updateContract.isPending}
                >
                  {updateContract.isPending ? 'Pausando...' : 'Confirmar pausa'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de rescisão */}
        {showRescindModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
            <div
              className="mx-4 w-full max-w-[440px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]"
              style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-error-100)] text-[var(--color-error-700)]">
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                    <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M8 5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
                    Rescindir contrato
                  </h3>
                  <p className="mt-1 text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
                    A rescisao do contrato implica multa de 10% sobre o valor total. O projeto sera arquivado.
                  </p>
                </div>
              </div>

              {contract.value != null && contract.value > 0 && (
                <div className="mt-4 flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-error-200)] bg-[var(--color-error-50)] p-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-error-100)] text-[var(--color-error-700)]">
                    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
                      <path d="M8 4.5v7M6 6.5c0-.8.9-1.5 2-1.5s2 .7 2 1.5-.9 1.5-2 1.5-2 .7-2 1.5.9 1.5 2 1.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--color-error-600)]">Multa rescisoria (10%)</p>
                    <p className="mt-0.5 text-[15px] font-bold text-[var(--color-error-700)]">{formatCurrency(contract.value * 0.10)}</p>
                  </div>
                </div>
              )}

              <div className="mt-4">
                <label className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-1 py-1">
                  <input
                    type="checkbox"
                    checked={rescindGenPenalty}
                    onChange={(e) => setRescindGenPenalty(e.target.checked)}
                    className="h-4 w-4 rounded border-[var(--color-border-default)] accent-[var(--color-brand-primary)]"
                  />
                  <span className="text-[13px] text-[var(--color-text-primary)]">Gerar parcela de multa</span>
                </label>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setShowRescindModal(false)} disabled={rescindContract.isPending}>
                  Cancelar
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    if (!companyId) return;
                    rescindContract.mutate({
                      id: contract.id,
                      companyId,
                      generatePenaltyInstallment: rescindGenPenalty,
                    });
                  }}
                  disabled={rescindContract.isPending}
                  className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-error-500)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--color-error-700)] disabled:opacity-40"
                >
                  {rescindContract.isPending ? 'Rescindindo...' : 'Confirmar rescisao'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de pagamento */}
        {payingInstallment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
            <div
              className="mx-4 w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]"
              style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-success-100)] text-[var(--color-success-700)]">
                  <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                    <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M5.5 8l2 2 3.5-3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
                    Registrar pagamento
                  </h3>
                  <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
                    Informe os dados do pagamento recebido.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Data do pagamento *</label>
                  <Input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Método *</label>
                  <Select
                    value={payMethod}
                    onChange={setPayMethod}
                    options={[
                      { value: '', label: 'Selecione' },
                      { value: 'PIX', label: 'PIX' },
                      { value: 'Boleto', label: 'Boleto' },
                      { value: 'Transferência', label: 'Transferência' },
                      { value: 'Cartão', label: 'Cartão' },
                    ]}
                    placeholder="Selecione o método"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                    Observação
                    <span className="ml-1.5 text-[11px] font-normal text-[var(--color-text-tertiary)]">opcional</span>
                  </label>
                  <textarea
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    placeholder="Alguma observação sobre o pagamento…"
                    rows={2}
                    className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2 text-[13px] text-[var(--color-text-primary)] outline-none transition-colors placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)]"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-end gap-2">
                <Button variant="ghost" size="sm" onClick={() => setPayingInstallment(null)} disabled={updateInstallment.isPending}>
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  onClick={handleConfirmPay}
                  disabled={updateInstallment.isPending || !payMethod || !payDate}
                >
                  {updateInstallment.isPending ? 'Salvando…' : 'Confirmar pagamento'}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/* ── Aditivos contratuais ──────────────────────────────── */

const ADDENDUM_TYPE_CONFIG: Record<string, { label: string; tone: 'info' | 'warning' }> = {
  minor: { label: 'Ajuste', tone: 'info' },
  major: { label: 'Rescopo', tone: 'warning' },
};

const ADDENDUM_STATUS_CONFIG: Record<string, { label: string; tone: 'neutral' | 'success' | 'error' }> = {
  draft: { label: 'Rascunho', tone: 'neutral' },
  approved: { label: 'Aprovado', tone: 'success' },
  cancelled: { label: 'Cancelado', tone: 'error' },
};

function AddendaSection({ contractId, companyId }: { contractId: string; companyId: string | null }) {
  const [showForm, setShowForm] = useState(false);
  const [adTitle, setAdTitle] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adType, setAdType] = useState<'minor' | 'major'>('minor');
  const [adValue, setAdValue] = useState('');
  const [adGenInstallment, setAdGenInstallment] = useState(false);

  const utils = trpc.useUtils();

  const { data: addenda, isLoading } = trpc.contractAddenda.list.useQuery(
    { contractId, companyId: companyId! },
    { enabled: !!companyId },
  );

  const createAddendum = trpc.contractAddenda.create.useMutation({
    onSuccess: () => {
      utils.contractAddenda.list.invalidate();
      utils.contractInstallments.list.invalidate();
      setShowForm(false);
      setAdTitle('');
      setAdDesc('');
      setAdType('minor');
      setAdValue('');
      setAdGenInstallment(false);
    },
  });

  const deleteAddendum = trpc.contractAddenda.delete.useMutation({
    onSuccess: () => utils.contractAddenda.list.invalidate(),
  });

  function handleCreate() {
    if (!companyId || !adTitle.trim()) return;
    const val = adValue.trim() ? parseFloat(adValue.replace(/[^\d.,]/g, '').replace(',', '.')) : undefined;
    createAddendum.mutate({
      contractId,
      companyId,
      title: adTitle.trim(),
      description: adDesc.trim() || undefined,
      changeType: adType,
      additionalValue: val && !isNaN(val) ? val : undefined,
      generateInstallment: adGenInstallment,
    });
  }

  if (!companyId) return null;

  return (
    <div className="no-print flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">
          Aditivos
        </h2>
        <Button
          size="sm"
          onClick={() => setShowForm((v) => !v)}
        >
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none">
            <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Novo aditivo
        </Button>
      </div>

      {/* Formulário */}
      {showForm && (
        <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
          <span className="text-[13px] font-semibold text-[var(--color-text-primary)]">Novo aditivo</span>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Título *</label>
              <Input
                value={adTitle}
                onChange={(e) => setAdTitle(e.target.value)}
                placeholder="Ex: Adição de banheiro social"
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                Descrição
                <span className="ml-1.5 text-[11px] font-normal text-[var(--color-text-tertiary)]">opcional</span>
              </label>
              <textarea
                value={adDesc}
                onChange={(e) => setAdDesc(e.target.value)}
                placeholder="Detalhes do aditivo…"
                rows={2}
                className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2 text-[13px] text-[var(--color-text-primary)] outline-none transition-colors placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)]"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">Tipo</label>
              <Select
                value={adType}
                onChange={(v) => setAdType(v as 'minor' | 'major')}
                options={[
                  { value: 'minor', label: 'Ajuste' },
                  { value: 'major', label: 'Rescopo' },
                ]}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="text-[12px] font-medium text-[var(--color-text-secondary)]">
                Valor adicional
                <span className="ml-1.5 text-[11px] font-normal text-[var(--color-text-tertiary)]">opcional</span>
              </label>
              <Input
                value={adValue}
                onChange={(e) => setAdValue(e.target.value)}
                placeholder="R$ 0,00"
              />
            </div>
          </div>
          <label className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-1 py-1">
            <input
              type="checkbox"
              checked={adGenInstallment}
              onChange={(e) => setAdGenInstallment(e.target.checked)}
              className="h-4 w-4 rounded border-[var(--color-border-default)] accent-[var(--color-brand-primary)]"
            />
            <span className="text-[13px] text-[var(--color-text-primary)]">Gerar parcela de cobrança</span>
          </label>
          <div className="flex items-center gap-2 pt-1">
            <Button
              size="sm"
              onClick={handleCreate}
              disabled={createAddendum.isPending || !adTitle.trim()}
            >
              {createAddendum.isPending ? 'Salvando…' : 'Adicionar'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      )}

      {/* Empty */}
      {!isLoading && addenda && addenda.length === 0 && !showForm && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-10 text-center">
          <p className="text-[13px] text-[var(--color-text-secondary)]">
            Nenhum aditivo registrado.
          </p>
        </div>
      )}

      {/* Lista */}
      {!isLoading && addenda && addenda.length > 0 && (
        <div className="flex flex-col gap-2">
          {addenda.map((ad) => {
            const typeBadge = ADDENDUM_TYPE_CONFIG[ad.change_type] ?? ADDENDUM_TYPE_CONFIG.minor!;
            const statusBadge = ADDENDUM_STATUS_CONFIG[ad.status] ?? ADDENDUM_STATUS_CONFIG.draft!;
            return (
              <div
                key={ad.id}
                className="flex flex-col gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-[14px] font-medium text-[var(--color-text-primary)]">{ad.title}</span>
                  {ad.description && (
                    <span className="truncate text-[12px] text-[var(--color-text-tertiary)]">{ad.description}</span>
                  )}
                  <span className="text-[12px] text-[var(--color-text-tertiary)]">
                    {new Date(ad.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    {ad.additional_value != null && ad.additional_value > 0 && (
                      <> · {formatCurrency(ad.additional_value)}</>
                    )}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone={typeBadge.tone}>{typeBadge.label}</Badge>
                  <Badge tone={statusBadge.tone}>{statusBadge.label}</Badge>
                  {ad.status === 'draft' && (
                    <button
                      type="button"
                      onClick={() => deleteAddendum.mutate({ id: ad.id, companyId: companyId! })}
                      disabled={deleteAddendum.isPending}
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)] disabled:opacity-50"
                      title="Excluir"
                    >
                      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                        <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
