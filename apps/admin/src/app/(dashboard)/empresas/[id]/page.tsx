'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { Badge, Button, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

const STATUS_BADGE: Record<string, { tone: 'success' | 'warning' | 'neutral' | 'error' | 'info'; label: string }> = {
  trial: { tone: 'neutral', label: 'Trial' },
  active: { tone: 'success', label: 'Ativo' },
  inactive: { tone: 'neutral', label: 'Inativo' },
  suspended: { tone: 'warning', label: 'Suspenso' },
  cancelled: { tone: 'error', label: 'Cancelado' },
};

const STATUS_OPTIONS = [
  { value: 'trial', label: 'Trial' },
  { value: 'active', label: 'Ativo' },
  { value: 'inactive', label: 'Inativo' },
  { value: 'suspended', label: 'Suspenso' },
  { value: 'cancelled', label: 'Cancelado' },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

type Member = {
  id: string;
  role: string;
  status: string;
  created_at: string;
  user: { id: string; name: string; email: string } | null;
};

export default function EmpresaDetailPage() {
  const { id } = useParams<{ id: string }>();
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.admin.getCompany.useQuery({ companyId: id });

  const toggleAmbassador = trpc.admin.toggleAmbassador.useMutation({
    onSuccess: () => { utils.admin.getCompany.invalidate({ companyId: id }); utils.admin.stats.invalidate(); },
  });

  const updateStatus = trpc.admin.updateCompanyStatus.useMutation({
    onSuccess: () => { utils.admin.getCompany.invalidate({ companyId: id }); utils.admin.stats.invalidate(); },
  });

  const [newStatus, setNewStatus] = useState('');

  if (isLoading || !data) {
    return (
      <div className="flex flex-col gap-6">
        <div className="h-8 w-48 animate-pulse rounded bg-[var(--color-bg-surface-subtle)]" />
        <div className="h-40 animate-pulse rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)]" />
      </div>
    );
  }

  const { company, members, subscription, couponUsage } = data;
  const badge = STATUS_BADGE[company.status] ?? STATUS_BADGE.trial!;
  const membersList = (members ?? []) as unknown as Member[];

  return (
    <div className="flex flex-col gap-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
        <Link href="/empresas" className="hover:text-[var(--color-text-primary)]">Empresas</Link>
        <span>/</span>
        <span className="text-[var(--color-text-secondary)]">{company.name}</span>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)]">
              {company.name}
            </h1>
            <Badge tone={badge.tone}>{badge.label}</Badge>
            {company.is_ambassador && (
              <span className="rounded-[var(--radius-full)] bg-[var(--color-warning-100)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-warning-700)]">
                ⭐ Embaixador
              </span>
            )}
          </div>
          <p className="mt-1 text-[13px] text-[var(--color-text-tertiary)]">
            {company.cnpj ?? '—'} · {company.email ?? '—'} · Criado em {formatDate(company.created_at)}
          </p>
        </div>
      </div>

      {/* Ações */}
      <div className="flex flex-wrap gap-3">
        {/* Toggle embaixador */}
        <Button
          size="sm"
          variant={company.is_ambassador ? 'secondary' : 'primary'}
          onClick={() => toggleAmbassador.mutate({ companyId: id })}
          disabled={toggleAmbassador.isPending}
        >
          {toggleAmbassador.isPending
            ? 'Processando…'
            : company.is_ambassador
              ? 'Remover embaixador'
              : 'Tornar embaixador'}
        </Button>

        {/* Alterar status */}
        <div className="flex items-center gap-2">
          <div style={{ width: '150px' }}>
            <Select
              value={newStatus || company.status}
              onChange={setNewStatus}
              options={STATUS_OPTIONS}
            />
          </div>
          {newStatus && newStatus !== company.status && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                updateStatus.mutate({ companyId: id, status: newStatus as 'trial' | 'active' | 'inactive' | 'suspended' | 'cancelled' });
                setNewStatus('');
              }}
              disabled={updateStatus.isPending}
            >
              {updateStatus.isPending ? 'Salvando…' : 'Salvar status'}
            </Button>
          )}
        </div>
      </div>

      {/* Info cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        {/* Dados da empresa */}
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
          <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">Dados</h3>
          <div className="mt-3 flex flex-col gap-2 text-[13px]">
            <Row label="Plano" value={company.plan} />
            <Row label="CNPJ" value={company.cnpj} />
            <Row label="Email" value={company.email} />
            <Row label="Telefone" value={company.phone} />
            <Row label="Website" value={company.website} />
            {company.address_city && (
              <Row label="Cidade" value={`${company.address_city}${company.address_state ? ` — ${company.address_state}` : ''}`} />
            )}
          </div>
        </div>

        {/* Assinatura */}
        <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
          <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">Assinatura</h3>
          {company.is_ambassador ? (
            <p className="mt-3 text-[13px] text-[var(--color-success-700)]">Embaixador — mensalidade gratuita</p>
          ) : subscription ? (
            <div className="mt-3 flex flex-col gap-2 text-[13px]">
              <Row label="Status" value={subscription.status} />
              <Row label="Valor" value={subscription.value ? `R$ ${Number(subscription.value).toFixed(2)}` : '—'} />
              <Row label="Pagamento" value={subscription.billing_type} />
              <Row label="Próximo venc." value={subscription.next_due_date ? formatDate(subscription.next_due_date) : '—'} />
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-[var(--color-text-tertiary)]">Sem assinatura ativa</p>
          )}

          {couponUsage && (
            <div className="mt-3 border-t border-[var(--color-border-default)] pt-3">
              <p className="text-[12px] font-medium text-[var(--color-text-secondary)]">Cupom aplicado</p>
              <p className="mt-1 text-[13px] text-[var(--color-text-primary)]">
                {(couponUsage as unknown as { coupon?: { code: string; owner_name: string } })?.coupon?.code ?? '—'} — {(couponUsage as unknown as { coupon?: { owner_name: string } })?.coupon?.owner_name ?? ''}
              </p>
              <p className="text-[12px] text-[var(--color-text-tertiary)]">
                Expira em {formatDate((couponUsage as unknown as { expires_at: string }).expires_at)}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Membros */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5">
        <h3 className="text-[14px] font-semibold text-[var(--color-text-primary)]">
          Equipe ({membersList.length} membro{membersList.length !== 1 ? 's' : ''})
        </h3>
        {membersList.length === 0 ? (
          <p className="mt-3 text-[13px] text-[var(--color-text-tertiary)]">Nenhum membro ativo.</p>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {membersList.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)] px-3 py-2">
                <div className="flex flex-col">
                  <span className="text-[13px] font-medium text-[var(--color-text-primary)]">
                    {(m.user as { name: string } | null)?.name ?? 'Sem nome'}
                  </span>
                  <span className="text-[12px] text-[var(--color-text-tertiary)]">
                    {(m.user as { email: string } | null)?.email ?? '—'}
                  </span>
                </div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-text-secondary)]">
                  {m.role}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[var(--color-text-secondary)]">{label}</span>
      <span className="text-[var(--color-text-primary)]">{value || '—'}</span>
    </div>
  );
}
