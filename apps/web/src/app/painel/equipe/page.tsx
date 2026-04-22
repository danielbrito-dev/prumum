'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

/* ── helpers ─────────────────────────────────────────────── */

const avatarColors = [
  '#2F3A4A', // brand-primary
  'var(--color-chip-info-fg)', // info
  'var(--color-chip-success-fg)', // success
  'var(--color-chip-warning-fg)', // warning
  'var(--color-chip-error-fg)', // error
  'var(--color-chip-accent-fg)', // accent
];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
  return (parts[0]?.[0] ?? '?').toUpperCase();
}

const roleLabels: Record<string, string> = {
  owner: 'Proprietário',
  admin: 'Administrador',
  manager: 'Gerente',
  member: 'Membro',
};

const roleBadgeStyles: Record<string, string> = {
  owner: 'bg-[var(--color-brand-primary)] text-white',
  admin: 'bg-[var(--color-info-100)] text-[var(--color-info-700)]',
  manager: 'bg-[var(--color-warning-100)] text-[var(--color-warning-700)]',
  member: 'bg-[var(--color-neutral-200)] text-[var(--color-neutral-600)]',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/* ── types ───────────────────────────────────────────────── */

type Member = {
  id: string;
  role: string;
  status: string;
  created_at: string;
  user: { id: string; name: string; email: string; status: string } | null;
};

/* ── page ────────────────────────────────────────────────── */

export default function EquipePage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: members, isLoading: loadingMembers } = trpc.memberships.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: me } = trpc.auth.me.useQuery();

  const utils = trpc.useUtils();

  const changeRoleMut = trpc.memberships.changeRole.useMutation({
    onSuccess: () => utils.memberships.list.invalidate(),
  });
  const revokeMut = trpc.memberships.revoke.useMutation({
    onSuccess: () => utils.memberships.list.invalidate(),
  });

  const [revokeTarget, setRevokeTarget] = useState<{ id: string; name: string } | null>(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(5);

  /* filtrar apenas membros ativos — cast necessário porque os
     placeholder types de @prumum/db não declaram Relationships */
  const activeMembers = useMemo(() => {
    if (!members) return [] as Member[];
    return (members as unknown as Member[]).filter((m) => m.status === 'active');
  }, [members]);

  /* permissões do usuário atual */
  const myMembership = me?.memberships?.find(
    (m) => (m.company as unknown as { id: string } | null)?.id === companyId && m.status === 'active',
  );
  const myRole = myMembership?.role;
  const isOwnerOrAdmin = myRole === 'owner' || myRole === 'admin';

  /* contar owners ativos */
  const ownerCount = activeMembers.filter((m) => m.role === 'owner').length;

  const totalPages = Math.max(1, Math.ceil(activeMembers.length / perPage));
  const paginated = activeMembers.slice((page - 1) * perPage, page * perPage);

  const isLoading = !companyId || loadingMembers;

  /* ── opções de role por contexto ───────────────────────── */

  function roleOptionsFor(member: Member): { value: string; label: string }[] {
    if (myRole === 'owner') {
      return [
        { value: 'owner', label: 'Proprietário' },
        { value: 'admin', label: 'Administrador' },
        { value: 'manager', label: 'Gerente' },
        { value: 'member', label: 'Membro' },
      ];
    }
    // admin não pode promover a owner
    return [
      { value: 'admin', label: 'Administrador' },
      { value: 'manager', label: 'Gerente' },
      { value: 'member', label: 'Membro' },
    ];
  }

  function canChangeRole(member: Member) {
    if (!isOwnerOrAdmin) return false;
    // Se é o único owner, não pode alterar o role dele
    if (member.role === 'owner' && ownerCount <= 1) return false;
    return true;
  }

  function canRevoke(member: Member) {
    if (!isOwnerOrAdmin) return false;
    // Não pode revogar owner (proteção extra — backend também bloqueia)
    if (member.role === 'owner') return false;
    // Não pode revogar a si mesmo
    if (member.user?.id === me?.user?.id) return false;
    return true;
  }

  function handleChangeRole(membershipId: string, role: string) {
    if (!companyId) return;
    changeRoleMut.mutate({ membershipId, companyId, role: role as 'owner' | 'admin' | 'manager' | 'member' });
  }

  function handleRevoke() {
    if (!companyId || !revokeTarget) return;
    revokeMut.mutate(
      { membershipId: revokeTarget.id, companyId },
      { onSettled: () => setRevokeTarget(null) },
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      {/* header */}
      <Reveal>
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <p className="technical-label">Equipe</p>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
              Equipe
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              Membros da empresa e seus papéis.
            </p>
          </div>
          <Link
            href="/painel/equipe/convites"
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-3 text-[13px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)] sm:h-10 sm:px-4 sm:text-sm"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 sm:hidden" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Convites
          </Link>
        </header>
      </Reveal>

      {/* loading */}
      {isLoading && (
        <div className="flex flex-col">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2"
            >
              <div className="h-9 w-9 animate-pulse rounded-full bg-[var(--color-bg-surface-subtle)]" />
              <div className="flex flex-1 flex-col gap-1.5">
                <div className="h-4 w-36 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-3 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
              <div className="h-5 w-20 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {/* vazio */}
      {!isLoading && activeMembers.length === 0 && (
        <div className="rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhum membro encontrado.
          </p>
        </div>
      )}

      {/* lista */}
      {!isLoading && activeMembers.length > 0 && (
        <Reveal delay={40}>
          <div role="list" className="flex flex-col gap-2">
            {paginated.map((member, idx) => {
              const name = member.user?.name ?? 'Sem nome';
              const email = member.user?.email ?? '';
              const color = avatarColors[idx % avatarColors.length]!;
              const isSelf = member.user?.id === me?.user?.id;

              return (
                <div
                  key={member.id}
                  role="listitem"
                  className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {/* avatar */}
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white"
                      style={{ backgroundColor: color }}
                    >
                      {getInitials(name)}
                    </div>

                    {/* nome + email */}
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-[15px] font-medium text-[var(--color-text-primary)]">
                        <span className="min-w-0 truncate">{name}</span>
                        {isSelf && (
                          <span className="shrink-0 text-[11px] font-normal text-[var(--color-text-tertiary)]">(você)</span>
                        )}
                      </span>
                      <span className="truncate text-[13px] text-[var(--color-text-tertiary)]">
                        {email}
                      </span>
                    </div>

                    {/* role badge */}
                    <span
                      className={`shrink-0 inline-flex items-center rounded-[var(--radius-full)] px-2.5 py-0.5 text-[11px] font-semibold ${roleBadgeStyles[member.role] ?? roleBadgeStyles.member}`}
                    >
                      {roleLabels[member.role] ?? member.role}
                    </span>
                  </div>

                  {/* data de entrada */}
                  <span className="hidden shrink-0 text-[12px] text-[var(--color-text-tertiary)] sm:block">
                    {formatDate(member.created_at)}
                  </span>

                  {/* acoes */}
                  {isOwnerOrAdmin && (
                    <div className="flex shrink-0 items-center gap-2">
                      {/* alterar role */}
                      {canChangeRole(member) ? (
                        <div className="w-[130px] sm:w-[150px]">
                          <Select
                            value={member.role}
                            onChange={(val) => handleChangeRole(member.id, val)}
                            options={roleOptionsFor(member)}
                            disabled={changeRoleMut.isPending}
                          />
                        </div>
                      ) : (
                        <div className="hidden sm:block" style={{ width: '150px' }} />
                      )}

                      {/* revogar */}
                      {canRevoke(member) ? (
                        <button
                          type="button"
                          onClick={() => setRevokeTarget({ id: member.id, name })}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)]"
                          title="Revogar acesso"
                        >
                          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                            <path
                              d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5"
                              stroke="currentColor"
                              strokeWidth="1.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </button>
                      ) : (
                        <div className="hidden w-9 sm:block" />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Reveal>
      )}

      {/* Paginação */}
      {!isLoading && activeMembers.length > 0 && (
        <div className="flex flex-col gap-4 border-t border-[var(--color-border-default)] pt-4">
          <div className="flex items-center justify-center gap-2">
            <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="group inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-30">
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5" fill="none"><path d="M8 2.5L4.5 6 8 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
              Anterior
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
              .map((p, idx, arr) => (
                <span key={p} className="contents">
                  {idx > 0 && arr[idx - 1]! < p - 1 && <span className="px-0.5 text-[12px] text-[var(--color-text-tertiary)]">…</span>}
                  <button type="button" onClick={() => setPage(p)} className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-[var(--radius-md)] px-1.5 text-[13px] font-medium transition-colors ${p === page ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]' : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]'}`}>{p}</button>
                </span>
              ))}

            <button type="button" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="group inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-30">
              Próximo
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5" fill="none"><path d="M4 2.5L7.5 6 4 9.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-[12px] text-[var(--color-text-tertiary)]">{(page - 1) * perPage + 1}–{Math.min(page * perPage, activeMembers.length)} de {activeMembers.length} membro{activeMembers.length !== 1 ? 's' : ''}</span>
            <div className="flex items-center gap-1.5">
              <span className="text-[12px] text-[var(--color-text-tertiary)]">Por página:</span>
              {[5, 10, 20, 50].map((n) => (
                <button key={n} type="button" onClick={() => { setPerPage(n); setPage(1); }} className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-[var(--radius-sm)] px-1.5 text-[11px] font-medium transition-colors ${n === perPage ? 'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]' : 'text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]'}`}>{n}</button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* modal revogar */}
      {revokeTarget && (
        <RevokeConfirmModal
          name={revokeTarget.name}
          revoking={revokeMut.isPending}
          onConfirm={handleRevoke}
          onCancel={() => setRevokeTarget(null)}
        />
      )}
    </div>
  );
}

/* ── modal de revogação ─────────────────────────────────── */

function RevokeConfirmModal({
  name,
  revoking,
  onConfirm,
  onCancel,
}: {
  name: string;
  revoking: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
      <div
        className="mx-4 w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]"
        style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-error-100)] text-[var(--color-error-700)]">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path
                d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
              Revogar acesso
            </h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
              Tem certeza que deseja revogar o acesso de{' '}
              <span className="font-medium text-[var(--color-text-primary)]">{name}</span>?
              Essa pessoa não poderá mais acessar a empresa.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={revoking}>
            Cancelar
          </Button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={revoking}
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-error-500)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--color-error-700)] disabled:opacity-60"
          >
            {revoking ? (
              <>
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
                  <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                Revogando...
              </>
            ) : (
              'Revogar'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
