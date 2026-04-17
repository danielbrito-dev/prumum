'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

/* ── helpers ─────────────────────────────────────────────── */

const roleLabels: Record<string, string> = {
  admin: 'Administrador',
  manager: 'Gerente',
  member: 'Membro',
};

const roleBadgeStyles: Record<string, string> = {
  admin: 'bg-[var(--color-info-100)] text-[var(--color-info-700)]',
  manager: 'bg-[var(--color-warning-100)] text-[var(--color-warning-700)]',
  member: 'bg-[var(--color-neutral-200)] text-[var(--color-neutral-600)]',
};

const statusLabels: Record<string, string> = {
  pending: 'Pendente',
  accepted: 'Aceito',
  expired: 'Expirado',
  cancelled: 'Cancelado',
};

const statusBadgeStyles: Record<string, string> = {
  pending: 'bg-[var(--color-warning-100)] text-[var(--color-warning-700)]',
  accepted: 'bg-[var(--color-success-100)] text-[var(--color-success-700)]',
  expired: 'bg-[var(--color-neutral-200)] text-[var(--color-neutral-600)]',
  cancelled: 'bg-[var(--color-neutral-200)] text-[var(--color-neutral-600)]',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/* ── types ───────────────────────────────────────────────── */

type Invite = {
  id: string;
  email: string;
  kind: string;
  role: string | null;
  client_id: string | null;
  status: string;
  expires_at: string;
  accepted_at: string | null;
  created_at: string;
};

/* ── page ────────────────────────────────────────────────── */

export default function ConvitesPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: invites, isLoading: loadingInvites } = trpc.invites.list.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const utils = trpc.useUtils();

  const cancelMut = trpc.invites.cancel.useMutation({
    onSuccess: () => utils.invites.list.invalidate(),
  });

  const resendMut = trpc.invites.createTeam.useMutation({
    onSuccess: () => utils.invites.list.invalidate(),
  });

  const [cancelTarget, setCancelTarget] = useState<{ id: string; email: string } | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);

  /* filtra apenas convites de equipe */
  const teamInvites = (invites as unknown as Invite[] | undefined)?.filter(
    (inv) => inv.kind === 'team',
  ) ?? [];

  const isLoading = !companyId || loadingInvites;

  /* ── ações ───────────────────────────────────────────── */

  function handleCancel() {
    if (!companyId || !cancelTarget) return;
    cancelMut.mutate(
      { inviteId: cancelTarget.id, companyId },
      { onSettled: () => setCancelTarget(null) },
    );
  }

  async function handleResend(invite: Invite) {
    if (!companyId || !invite.role) return;
    setResendingId(invite.id);
    try {
      await cancelMut.mutateAsync({ inviteId: invite.id, companyId });
      await resendMut.mutateAsync({
        companyId,
        email: invite.email,
        role: invite.role as 'admin' | 'manager' | 'member',
      });
    } finally {
      setResendingId(null);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-6">
      {/* breadcrumb + voltar */}
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/equipe" className="hover:text-[var(--color-text-primary)]">
              Equipe
            </Link>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Convites</span>
          </nav>
          <Link
            href="/painel/equipe"
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
          >
            <svg
              viewBox="0 0 12 12"
              className="h-3 w-3 transition-transform duration-200 group-hover:-translate-x-0.5"
              aria-hidden="true"
            >
              <path
                d="M9 6H3M5.5 3.5L3 6l2.5 2.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span className="hidden sm:inline">Voltar para equipe</span>
            <span className="sm:hidden">Voltar</span>
          </Link>
        </div>
      </Reveal>

      {/* header */}
      <Reveal delay={40}>
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <p className="technical-label">CONVITES</p>
            <h1 className="font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[28px]">
              Convites
            </h1>
            <p className="text-[14px] text-[var(--color-text-secondary)]">
              Convites enviados para a equipe.
            </p>
          </div>
          <Link
            href="/painel/equipe/convites/novo"
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-3 text-[13px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)] sm:h-10 sm:px-4 sm:text-sm"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <span className="hidden sm:inline">Novo convite</span>
          </Link>
        </header>
      </Reveal>

      {/* loading */}
      {isLoading && (
        <div className="flex flex-col">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2"
            >
              <div className="flex items-center gap-3">
                <div className="h-4 w-44 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-5 w-20 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
                <div className="h-5 w-16 animate-pulse rounded-[var(--radius-full)] bg-[var(--color-bg-surface-subtle)]" />
              </div>
              <div className="h-3 w-24 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      )}

      {/* empty */}
      {!isLoading && teamInvites.length === 0 && (
        <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-20 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Nenhum convite enviado ainda.
          </p>
          <Link
            href="/painel/equipe/convites/novo"
            className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_92%,black)]"
          >
            Enviar primeiro convite
          </Link>
        </div>
      )}

      {/* lista */}
      {!isLoading && teamInvites.length > 0 && (
        <Reveal delay={60}>
          <div role="list" className="flex flex-col gap-2">
            {teamInvites.map((invite) => (
              <div
                key={invite.id}
                role="listitem"
                className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2 transition-all duration-150 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-sm)] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                {/* lado esquerdo: email + badges */}
                <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
                  <span className="min-w-0 truncate text-[15px] font-medium text-[var(--color-text-primary)]">
                    {invite.email}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-[var(--radius-full)] px-2.5 py-0.5 text-[11px] font-semibold ${roleBadgeStyles[invite.role ?? ''] ?? roleBadgeStyles.member}`}
                  >
                    {roleLabels[invite.role ?? ''] ?? invite.role}
                  </span>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-[var(--radius-full)] px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeStyles[invite.status] ?? statusBadgeStyles.cancelled}`}
                  >
                    {statusLabels[invite.status] ?? invite.status}
                  </span>
                </div>

                {/* lado direito: data + acoes */}
                <div className="flex shrink-0 items-center gap-3">
                  <span className="hidden text-[12px] text-[var(--color-text-tertiary)] sm:block">
                    {formatDate(invite.created_at)}
                  </span>

                  {invite.status === 'pending' && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleResend(invite)}
                        disabled={resendingId === invite.id}
                        className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-2 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-50 sm:px-3"
                      >
                        {resendingId === invite.id ? (
                          <>
                            <svg viewBox="0 0 16 16" className="h-3 w-3 animate-spin" fill="none">
                              <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
                              <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                            </svg>
                            <span className="hidden sm:inline">Reenviando...</span>
                          </>
                        ) : (
                          'Reenviar'
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelTarget({ id: invite.id, email: invite.email })}
                        className="inline-flex h-8 items-center rounded-[var(--radius-md)] px-2 text-[12px] font-medium text-[var(--color-error-500)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)] sm:px-3"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Reveal>
      )}

      {/* contador */}
      {!isLoading && teamInvites.length > 0 && (
        <p className="text-[12px] text-[var(--color-text-tertiary)]">
          {teamInvites.length} convite{teamInvites.length !== 1 ? 's' : ''}
        </p>
      )}

      {/* modal cancelar */}
      {cancelTarget && (
        <CancelConfirmModal
          email={cancelTarget.email}
          cancelling={cancelMut.isPending}
          onConfirm={handleCancel}
          onCancel={() => setCancelTarget(null)}
        />
      )}
    </div>
  );
}

/* ── modal de cancelamento ─────────────────────────────── */

function CancelConfirmModal({
  email,
  cancelling,
  onConfirm,
  onCancel,
}: {
  email: string;
  cancelling: boolean;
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
                d="M8 3v6M8 11.5v.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </div>
          <div>
            <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
              Cancelar convite
            </h3>
            <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
              Tem certeza que deseja cancelar o convite para{' '}
              <span className="font-medium text-[var(--color-text-primary)]">{email}</span>?
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onCancel} disabled={cancelling}>
            Voltar
          </Button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={cancelling}
            className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-error-500)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--color-error-700)] disabled:opacity-60"
          >
            {cancelling ? (
              <>
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none">
                  <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
                  <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
                Cancelando...
              </>
            ) : (
              'Cancelar convite'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
