'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, DateInput, Input, Label, Select } from '@prumum/ui';
import { Reveal } from '@/components/site/reveal';
import { trpc } from '@/lib/trpc/client';

const PDF_TEMPLATES = [
  { value: 'modelo-1', label: 'Modelo 1 (padrão)' },
];

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

const statusFilterOptions = [
  { value: '', label: 'Todos' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'overdue', label: 'Vencidos' },
  { value: 'paid', label: 'Pagos' },
];

function statusBadge(inst: { status: string; is_overdue?: boolean }) {
  if (inst.status === 'paid') return <Badge tone="success">Pago</Badge>;
  if (inst.status === 'cancelled') return <Badge tone="neutral">Cancelado</Badge>;
  if (inst.is_overdue) return <Badge tone="error">Vencido</Badge>;
  return <Badge tone="warning">Pendente</Badge>;
}

export default function ContasAReceberPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: me } = trpc.auth.me.useQuery();
  const myMembership = me?.memberships?.find(
    (m) => (m.company as unknown as { id: string } | null)?.id === companyId && m.status === 'active',
  );
  const role = myMembership?.role;
  const canAccess = role === 'owner' || role === 'admin';

  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');

  const [paying, setPaying] = useState<{ id: string; description: string; value: number } | null>(null);
  const [payDate, setPayDate] = useState('');
  const [payValue, setPayValue] = useState('');
  const [payMethod, setPayMethod] = useState('pix');
  const [payNotes, setPayNotes] = useState('');
  const [pdfTemplate, setPdfTemplate] = useState('modelo-1');

  // Persistir escolha no localStorage
  useEffect(() => {
    const saved = localStorage.getItem('prumum:pdf-template');
    if (saved) setPdfTemplate(saved);
  }, []);
  useEffect(() => {
    localStorage.setItem('prumum:pdf-template', pdfTemplate);
  }, [pdfTemplate]);

  const ensureReceipt = trpc.receipts.ensureForInstallment.useMutation();

  async function openReceiptPdf(installmentId: string, existingReceiptId: string | null) {
    if (!companyId) return;
    let receiptId = existingReceiptId;
    if (!receiptId) {
      try {
        const result = await ensureReceipt.mutateAsync({ installmentId, companyId });
        receiptId = result.id;
        utils.contractInstallments.listByCompany.invalidate();
      } catch {
        return;
      }
    }
    window.open(`/painel/financeiro/recibos/${receiptId}?autoprint=1&template=${pdfTemplate}`, '_blank');
  }

  const utils = trpc.useUtils();

  const { data: items, isLoading } = trpc.contractInstallments.listByCompany.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId && canAccess },
  );

  const updateInstallment = trpc.contractInstallments.update.useMutation({
    onSuccess: () => {
      utils.contractInstallments.listByCompany.invalidate();
      utils.contractInstallments.summary.invalidate();
      setPaying(null);
    },
  });

  function openPayModal(inst: { id: string; description: string; value: number }) {
    setPaying(inst);
    setPayDate(new Date().toISOString().split('T')[0] as string);
    setPayValue(String(inst.value));
    setPayMethod('pix');
    setPayNotes('');
  }

  function confirmPay() {
    if (!paying || !companyId) return;
    const val = parseFloat(payValue.replace(/[^\d.,]/g, '').replace(',', '.'));
    updateInstallment.mutate({
      id: paying.id,
      companyId,
      status: 'paid',
      paidAt: payDate,
      paymentMethod: payMethod,
      notes: payNotes.trim() || null,
      ...(val && !isNaN(val) && val !== paying.value && { value: val }),
    });
  }

  const filtered = useMemo(() => {
    let result = items ?? [];
    if (statusFilter === 'overdue') {
      result = result.filter((i) => i.status === 'pending' && i.is_overdue);
    } else if (statusFilter === 'pending') {
      result = result.filter((i) => i.status === 'pending' && !i.is_overdue);
    } else if (statusFilter === 'paid') {
      result = result.filter((i) => i.status === 'paid');
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((i) => i.description.toLowerCase().includes(q));
    }
    return result;
  }, [items, statusFilter, search]);

  const totals = useMemo(() => {
    let pending = 0;
    let overdue = 0;
    let paid = 0;
    for (const i of items ?? []) {
      const v = Number(i.value);
      if (i.status === 'paid') paid += v;
      else if (i.status === 'pending' && i.is_overdue) overdue += v;
      else if (i.status === 'pending') pending += v;
    }
    return { pending, overdue, paid };
  }, [items]);

  if (!canAccess && me) {
    return (
      <div className="mx-auto flex w-full max-w-[1080px] flex-col items-center gap-4 rounded-[var(--radius-xl)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
        <p className="text-[15px] text-[var(--color-text-secondary)]">
          Apenas proprietários e administradores têm acesso ao módulo financeiro.
        </p>
        <Link href="/painel" className="text-[13px] font-medium text-[var(--color-brand-primary)] hover:underline">
          Voltar para o painel
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/financeiro" className="hover:text-[var(--color-text-primary)]">Financeiro</Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Contas a receber</span>
          </nav>
          <Link
            href="/painel/financeiro"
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
        <header className="flex flex-col gap-1.5">
          <p className="technical-label">Contas a Receber</p>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[28px]">
            Contas a receber
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Parcelas de contratos da empresa, com vencimentos, pagamentos e status.
          </p>
        </header>
      </Reveal>

      {/* Totalizadores */}
      <Reveal delay={60}>
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-3">
          <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-text-tertiary)]">Pendentes</span>
            <span className="text-[18px] font-semibold text-[var(--color-text-primary)]">{formatCurrency(totals.pending)}</span>
          </div>
          <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-[var(--color-error-200)] bg-[var(--color-error-50)] p-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-error-700)]">Vencidos</span>
            <span className="text-[18px] font-semibold text-[var(--color-error-700)]">{formatCurrency(totals.overdue)}</span>
          </div>
          <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-[var(--color-success-200)] bg-[var(--color-success-50)] p-4">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-success-700)]">Recebidos</span>
            <span className="text-[18px] font-semibold text-[var(--color-success-700)]">{formatCurrency(totals.paid)}</span>
          </div>
        </div>
      </Reveal>

      {/* Filtros */}
      <Reveal delay={80}>
        <div className="flex flex-wrap items-end gap-3">
          <div style={{ width: '180px' }}>
            <Select value={statusFilter} onChange={setStatusFilter} options={statusFilterOptions} placeholder="Todos" />
          </div>
          <div className="flex-1" style={{ minWidth: '200px', maxWidth: '320px' }}>
            <Input placeholder="Buscar por descrição…" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1" style={{ width: '200px' }}>
            <span className="text-[11px] font-medium text-[var(--color-text-tertiary)]">Modelo de PDF</span>
            <Select value={pdfTemplate} onChange={setPdfTemplate} options={PDF_TEMPLATES} />
          </div>
        </div>
      </Reveal>

      {/* Lista */}
      {isLoading && (
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            {items && items.length > 0 ? 'Nenhuma parcela com esses filtros.' : 'Nenhuma parcela cadastrada ainda.'}
          </p>
        </div>
      )}

      {!isLoading && filtered.length > 0 && (
        <Reveal delay={100}>
          <div className="flex flex-col gap-2">
            {filtered.map((inst) => (
              <Link
                key={inst.id}
                href={inst.project_id ? `/painel/projetos/${inst.project_id}/contratos` : '#'}
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-all duration-150 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)]"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14px] font-medium text-[var(--color-text-primary)]">{inst.description}</span>
                    {inst.installment_number && inst.installment_total && (
                      <span className="rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--color-text-tertiary)]">
                        {inst.installment_number}/{inst.installment_total}
                      </span>
                    )}
                  </div>
                  <span className="text-[12px] text-[var(--color-text-tertiary)]">
                    {inst.client_name && <>Cliente: <span className="text-[var(--color-text-secondary)]">{inst.client_name}</span> · </>}
                    {inst.project_name && <>Projeto: <span className="text-[var(--color-text-secondary)]">{inst.project_name}</span></>}
                  </span>
                  <span className="text-[12px] text-[var(--color-text-tertiary)]">
                    {inst.contract_title && <>Contrato: <span className="text-[var(--color-text-secondary)]">{inst.contract_title}</span> · </>}
                    Venc: {formatDate(inst.due_date)}
                    {inst.paid_at && ` · Pago em ${formatDate(inst.paid_at)}`}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                    {formatCurrency(Number(inst.value))}
                  </span>
                  {statusBadge(inst)}
                  {inst.status === 'pending' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        openPayModal({ id: inst.id, description: inst.description, value: Number(inst.value) });
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-success-300)] px-2 text-[11px] font-medium text-[var(--color-success-700)] transition-colors hover:bg-[var(--color-success-100)]"
                      title="Dar baixa"
                    >
                      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                        <path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      Dar baixa
                    </button>
                  )}
                  {inst.status === 'paid' && (
                    <>
                      {inst.receipt_id && (
                        <Link
                          href={`/painel/financeiro/recibos/${inst.receipt_id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-2 text-[11px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)]"
                          title="Ver recibo"
                        >
                          <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                            <path d="M2.5 2h5l2 2v6h-7V2z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                            <path d="M4 5.5h4M4 7.5h4M4 9.5h2.5" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
                          </svg>
                          Ver
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          openReceiptPdf(inst.id, inst.receipt_id);
                        }}
                        disabled={ensureReceipt.isPending}
                        className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)] px-2 text-[11px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)] disabled:opacity-40"
                        title="Gerar PDF do recibo"
                      >
                        <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                          <path d="M3 1h5l2 2v8H3V1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
                          <path d="M7 1v2h2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        PDF
                      </button>
                    </>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </Reveal>
      )}

      {/* Modal de baixa */}
      {paying && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-[440px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]" style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}>
            <div className="mb-5">
              <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
                Dar baixa em pagamento
              </h3>
              <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">{paying.description}</p>
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pay-date">Data do pagamento</Label>
                <DateInput id="pay-date" value={payDate} onChange={setPayDate} />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pay-value">Valor pago</Label>
                <Input id="pay-value" value={payValue} onChange={(e) => setPayValue(e.target.value)} placeholder="R$ 0,00" />
                <p className="text-[11px] text-[var(--color-text-tertiary)]">
                  Valor original: {formatCurrency(paying.value)}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pay-method">Método</Label>
                <Select
                  id="pay-method"
                  value={payMethod}
                  onChange={setPayMethod}
                  options={[
                    { value: 'pix', label: 'PIX' },
                    { value: 'boleto', label: 'Boleto' },
                    { value: 'transferencia', label: 'Transferência' },
                    { value: 'cartao', label: 'Cartão' },
                    { value: 'dinheiro', label: 'Dinheiro' },
                    { value: 'outro', label: 'Outro' },
                  ]}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="pay-notes">Observação (opcional)</Label>
                <textarea
                  id="pay-notes"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  rows={2}
                  placeholder="Ex: parcela recebida por PIX no dia…"
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2 text-[13px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] outline-none focus:border-[var(--color-border-focus)]"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2 border-t border-[var(--color-border-default)] pt-5">
              <Button variant="ghost" onClick={() => setPaying(null)} disabled={updateInstallment.isPending}>
                Cancelar
              </Button>
              <Button onClick={confirmPay} disabled={updateInstallment.isPending || !payDate}>
                {updateInstallment.isPending ? 'Salvando…' : 'Confirmar pagamento'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
