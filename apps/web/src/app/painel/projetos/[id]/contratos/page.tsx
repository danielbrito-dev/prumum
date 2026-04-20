'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useMemo, useRef, useState } from 'react';
import { Badge, Button, Input, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

/* ── helpers ─────────────────────────────────────────────── */

type ContractStatus = 'draft' | 'sent' | 'signed' | 'cancelled';

const STATUS_CONFIG: Record<ContractStatus, { tone: 'neutral' | 'success' | 'warning' | 'info' | 'error'; label: string }> = {
  draft: { tone: 'neutral', label: 'Rascunho' },
  sent: { tone: 'info', label: 'Enviado' },
  signed: { tone: 'success', label: 'Assinado' },
  cancelled: { tone: 'error', label: 'Cancelado' },
};

const statusFilterOptions = [
  { value: '', label: 'Todos' },
  { value: 'draft', label: 'Rascunho' },
  { value: 'sent', label: 'Enviado' },
  { value: 'signed', label: 'Assinado' },
  { value: 'cancelled', label: 'Cancelado' },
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

  const utils = trpc.useUtils();

  const createContract = trpc.contracts.create.useMutation({
    onSuccess: (data) => {
      utils.contracts.list.invalidate();
      setShowNewForm(false);
      setViewingContract(data);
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
  const [createError, setCreateError] = useState<string | null>(null);
  const [viewingContract, setViewingContract] = useState<{ id: string; title: string; content: string; status: string; value: number | null; created_at: string } | null>(null);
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
    createContract.mutate({
      companyId,
      projectId: id,
      clientId: project!.client_id!,
      templateId: selectedTemplateId,
      title: contractTitle.trim(),
      value: val && !isNaN(val) ? val : undefined,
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
  onView: (c: { id: string; title: string; content: string; status: string; value: number | null; created_at: string }) => void;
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
  contract: { id: string; title: string; content: string; status: string; value: number | null; created_at: string };
  onBack: () => void;
  projectId: string;
}) {
  const printRef = useRef<HTMLDivElement>(null);
  const badge = STATUS_CONFIG[contract.status as ContractStatus] ?? STATUS_CONFIG.draft;

  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: company } = trpc.companies.get.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  function handlePrint() {
    window.print();
  }

  return (
    <>
      {/* Print styles */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #contract-print, #contract-print * { visibility: visible !important; }
          #contract-print {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            padding: 40px 60px !important;
            font-size: 13px !important;
            line-height: 1.8 !important;
            color: #000 !important;
          }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="mx-auto flex w-full max-w-[800px] flex-col gap-6">
        {/* Header (não imprime) */}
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
              <button
                type="button"
                onClick={onBack}
                className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
              >
                <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true">
                  <path d="M9 6H3M5.5 3.5L3 6l2.5 2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Voltar
              </button>
            </div>
          </Reveal>

          <Reveal delay={40}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                  {contract.title}
                </h1>
                <Badge tone={badge.tone}>{badge.label}</Badge>
              </div>
              <Button onClick={handlePrint}>
                <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
                  <path d="M4 6V1h8v5M4 12H2V7h12v5h-2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  <rect x="4" y="10" width="8" height="5" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                </svg>
                Imprimir
              </Button>
            </div>
          </Reveal>

          <Reveal delay={60}>
            <div className="flex items-center gap-4 text-[13px] text-[var(--color-text-tertiary)]">
              <span>Gerado em {formatDate(contract.created_at)}</span>
              {contract.value != null && <span>Valor: {formatCurrency(contract.value)}</span>}
            </div>
          </Reveal>
        </div>

        {/* Conteúdo do contrato (imprimível) */}
        <Reveal delay={80}>
          <div
            id="contract-print"
            ref={printRef}
            className="rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 sm:p-10"
          >
            {/* Logo + header do escritório (visível na impressão) */}
            {company && (
              <div className="mb-8 border-b border-[var(--color-border-default)] pb-6">
                <p className="text-[18px] font-semibold text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-display)' }}>
                  {company.name}
                </p>
                {(company.cnpj || company.email || company.phone) && (
                  <p className="mt-1 text-[12px] text-[var(--color-text-tertiary)]">
                    {[company.cnpj, company.email, company.phone].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            )}

            {/* Conteúdo do contrato */}
            <div
              className="text-[14px] leading-[1.8] text-[var(--color-text-primary)]"
              style={{ whiteSpace: 'pre-wrap', fontFamily: 'var(--font-body)' }}
            >
              {contract.content}
            </div>

            {/* Espaço para assinaturas */}
            <div className="mt-16 grid grid-cols-2 gap-8">
              <div className="flex flex-col items-center gap-2">
                <div className="h-px w-full bg-[var(--color-border-default)]" />
                <span className="text-[12px] text-[var(--color-text-tertiary)]">Contratante</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div className="h-px w-full bg-[var(--color-border-default)]" />
                <span className="text-[12px] text-[var(--color-text-tertiary)]">Contratado</span>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </>
  );
}
