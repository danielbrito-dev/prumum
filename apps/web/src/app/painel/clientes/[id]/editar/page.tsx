'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Badge, Button, DateInput, Input, Label, Select, Tabs } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';
import {
  AddressFields,
  EMPTY_ADDRESS,
  isAddressComplete,
  type AddressData,
} from '@/components/forms/address-fields';

/* ── helpers ─────────────────────────────────────────────── */

const avatarColors = ['#2F3A4A', 'var(--color-chip-info-fg)', 'var(--color-chip-success-fg)', 'var(--color-chip-warning-fg)', 'var(--color-chip-error-fg)', 'var(--color-chip-accent-fg)'];

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0]![0]! + parts[parts.length - 1]![0]!).toUpperCase();
  return (parts[0]?.[0] ?? '?').toUpperCase();
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
}

/* ── types ───────────────────────────────────────────────── */

type AccessRow = {
  id: string;
  label: string | null;
  status: string;
  created_at: string;
  user: { id: string; name: string; email: string } | null;
};

type InviteRow = {
  id: string;
  email: string;
  label: string | null;
  status: string;
  created_at: string;
  expires_at: string;
};

/* ── page ────────────────────────────────────────────────── */

export default function EditarClientePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;

  const { data: client, isLoading } = trpc.clients.get.useQuery(
    { id, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const [activeTab, setActiveTab] = useState('dados');

  /* ── form state (tab dados) ─────────────────────────────── */
  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [birthday, setBirthday] = useState('');
  const [billing, setBilling] = useState<AddressData>(EMPTY_ADDRESS);
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [error, setError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (client && !initialized) {
      setName(client.name);
      setCpf(client.document ?? '');
      setEmail(client.email ?? '');
      setBirthday(client.birthday ?? '');
      setPhone(client.phone ?? '');
      setStatus(client.status as 'active' | 'inactive');
      setBilling({
        zip: client.billing_zip ?? '',
        street: client.billing_street ?? '',
        number: client.billing_number ?? '',
        neighborhood: client.billing_neighborhood ?? '',
        city: client.billing_city ?? '',
        state: client.billing_state ?? '',
      });
      setInitialized(true);
    }
  }, [client, initialized]);

  const utils = trpc.useUtils();
  const updateClient = trpc.clients.update.useMutation({
    onSuccess: () => {
      utils.clients.get.invalidate({ id, companyId: companyId! });
      utils.clients.list.invalidate({ companyId: companyId! });
      router.push('/painel/clientes');
      router.refresh();
    },
    onError: (err) => setError(err.message),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!companyId) return;
    if (name.trim().length < 2) { setError('Informe o nome completo.'); return; }
    const cleanCpf = cpf.replace(/\D/g, '');
    if (cleanCpf.length > 0 && cleanCpf.length !== 11) { setError('CPF incompleto.'); return; }
    if (!email.trim()) { setError('Informe o e-mail.'); return; }
    if (!birthday) { setError('Informe a data de aniversário.'); return; }
    if (!isAddressComplete(billing)) { setError('Preencha todos os campos do endereço.'); return; }
    updateClient.mutate({ id, companyId, name: name.trim(), email: email.trim(), document: cpf, birthday, billing, phone: phone || null, status });
  }

  /* ── acesso ao portal state (tab acesso) ────────────────── */
  const { data: accessData, isLoading: loadingAccess } = trpc.clients.listAccess.useQuery(
    { clientId: id, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const [inviteLabel, setInviteLabel] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<{ id: string; email: string } | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const labelInputRef = useRef<HTMLInputElement>(null);

  const createInviteMut = trpc.invites.createClient.useMutation({
    onSuccess: () => {
      utils.clients.listAccess.invalidate({ clientId: id, companyId: companyId! });
      setInviteLabel('');
      setInviteEmail('');
      setInviteError(null);
    },
    onError: (err) => setInviteError(err.message),
  });

  const cancelInviteMut = trpc.invites.cancel.useMutation({
    onSuccess: () => utils.clients.listAccess.invalidate({ clientId: id, companyId: companyId! }),
  });

  const accesses = (accessData?.accesses ?? []) as unknown as AccessRow[];
  const pendingInvites = ((accessData?.invites ?? []) as unknown as InviteRow[]).filter((inv) => inv.status === 'pending');
  const accessCount = accesses.filter((a) => a.status === 'active').length + pendingInvites.length;

  function handleSendInvite(e: FormEvent) {
    e.preventDefault();
    setInviteError(null);
    if (!companyId) return;
    const trimmedEmail = inviteEmail.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setInviteError('Informe um e-mail válido.');
      return;
    }
    createInviteMut.mutate({ companyId, clientId: id, email: trimmedEmail, label: inviteLabel.trim() || undefined });
  }

  function handleCancelInvite() {
    if (!companyId || !cancelTarget) return;
    cancelInviteMut.mutate({ inviteId: cancelTarget.id, companyId }, { onSettled: () => setCancelTarget(null) });
  }

  async function handleResendInvite(invite: InviteRow) {
    if (!companyId) return;
    setResendingId(invite.id);
    try {
      await cancelInviteMut.mutateAsync({ inviteId: invite.id, companyId });
      await createInviteMut.mutateAsync({ companyId, clientId: id, email: invite.email, label: invite.label || undefined });
    } finally { setResendingId(null); }
  }

  /* ── tabs ────────────────────────────────────────────────── */

  const tabs = [
    {
      id: 'dados',
      label: 'Dados',
      icon: <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none"><path d="M3 3h8M3 7h5M3 11h7" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>,
    },
    {
      id: 'acesso',
      label: 'Acesso ao portal',
      icon: <svg viewBox="0 0 14 14" className="h-3.5 w-3.5" fill="none"><path d="M7 1v4M3.5 3.5L5.6 5.6M10.5 3.5L8.4 5.6M1 7h4M9 7h4M3.5 10.5L5.6 8.4M10.5 10.5L8.4 8.4M7 9v4" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" /></svg>,
      badge: accessCount || undefined,
    },
  ];

  /* ── render ─────────────────────────────────────────────── */

  if (isLoading || !client) {
    return (
      <div className="mx-auto max-w-[560px]">
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[560px]">
      <Reveal>
        <div className="flex items-center justify-between">
          <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
            <Link href="/painel/clientes" className="hover:text-[var(--color-text-primary)]">Clientes</Link>
            <span>/</span>
            <span className="hover:text-[var(--color-text-primary)]">{client.name}</span>
            <span>/</span>
            <span className="text-[var(--color-text-secondary)]">Editar</span>
          </nav>
          <Link
            href="/painel/clientes"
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
        <div className="mt-4">
          <div className="flex items-center gap-3 mb-1">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          </div>
          <h1 className="font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            Editar cliente
          </h1>
          <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">{client.name}</p>
        </div>
      </Reveal>

      <div className="mt-6">
        <Tabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
      </div>

      {/* ── Tab: Dados ────────────────────────────────────── */}
      {activeTab === 'dados' && (
        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-6" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Nome completo *</Label>
            <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="cpf">CPF *</Label>
              <Input id="cpf" value={cpf} onChange={(e) => setCpf(e.target.value)} maxLength={14} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="birthday">Data de aniversário *</Label>
              <DateInput id="birthday" required value={birthday} onChange={setBirthday} />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="email">E-mail *</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="phone">Telefone</Label>
              <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="status">Status</Label>
            <Select id="status" value={status} onChange={(v) => setStatus(v as 'active' | 'inactive')} options={[{ value: 'active', label: 'Ativo' }, { value: 'inactive', label: 'Inativo' }]} />
          </div>

          <div className="border-t border-[var(--color-border-default)] pt-5">
            <AddressFields value={billing} onChange={setBilling} prefix="billing" label="Endereço de cobrança" />
          </div>

          {error && (
            <div role="alert" className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]">
              <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
                <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
                <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
            <Button type="submit" disabled={updateClient.isPending}>
              {updateClient.isPending ? 'Salvando…' : 'Salvar alterações'}
            </Button>
            <Button type="button" variant="ghost" onClick={() => router.push('/painel/clientes')}>Cancelar</Button>
          </div>
        </form>
      )}

      {/* ── Tab: Acesso ao portal ─────────────────────────── */}
      {activeTab === 'acesso' && (
        <div className="mt-6 flex flex-col gap-6">
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Pessoas que podem acessar o portal deste cliente. O convite é enviado por e-mail.
          </p>

          {/* loading */}
          {loadingAccess && (
            <div className="flex flex-col gap-0">
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2">
                  <div className="h-9 w-9 animate-pulse rounded-full bg-[var(--color-bg-surface-subtle)]" />
                  <div className="flex flex-1 flex-col gap-1.5">
                    <div className="h-4 w-36 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                    <div className="h-3 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* empty state */}
          {!loadingAccess && accesses.length === 0 && pendingInvites.length === 0 && (
            <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-12 text-center">
              <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhuma pessoa tem acesso ao portal deste cliente.</p>
              <Button type="button" variant="secondary" size="sm" onClick={() => labelInputRef.current?.focus()}>
                Convidar primeira pessoa
              </Button>
            </div>
          )}

          {/* active accesses */}
          {!loadingAccess && accesses.length > 0 && (
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)]">Acessos</p>
              <div role="list" className="mt-2 flex flex-col gap-2">
                {accesses.map((access, idx) => {
                  const userName = access.user?.name ?? 'Sem nome';
                  const userEmail = access.user?.email ?? '';
                  const color = avatarColors[idx % avatarColors.length]!;
                  const isActive = access.status === 'active';
                  return (
                    <div key={access.id} role="listitem" className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold text-white" style={{ backgroundColor: color }}>
                        {getInitials(userName)}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[14px] font-medium text-[var(--color-text-primary)]">{userName}</span>
                          {access.label && (
                            <span className="shrink-0 rounded-[var(--radius-full)] border border-[var(--color-brand-accent)]/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.04em]" style={{ color: 'var(--color-brand-accent)' }}>
                              {access.label}
                            </span>
                          )}
                        </div>
                        <span className="truncate text-[12px] text-[var(--color-text-tertiary)]">{userEmail}</span>
                      </div>
                      <Badge tone={isActive ? 'success' : 'neutral'}>{isActive ? 'Ativo' : 'Revogado'}</Badge>
                      <span className="hidden shrink-0 text-[12px] text-[var(--color-text-tertiary)] sm:block">{formatDate(access.created_at)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* pending invites */}
          {!loadingAccess && pendingInvites.length > 0 && (
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-text-tertiary)]">Convites pendentes</p>
              <div role="list" className="mt-2 flex flex-col gap-2">
                {pendingInvites.map((invite) => (
                  <div key={invite.id} role="listitem" className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-4 mb-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {invite.label && (
                        <span className="shrink-0 text-[13px] font-medium text-[var(--color-text-primary)]">{invite.label}</span>
                      )}
                      <span className="truncate text-[13px] text-[var(--color-text-secondary)]">{invite.email}</span>
                      <Badge tone="warning">Pendente</Badge>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden text-[12px] text-[var(--color-text-tertiary)] sm:block">{formatDate(invite.created_at)}</span>
                      <button
                        type="button"
                        onClick={() => handleResendInvite(invite)}
                        disabled={resendingId === invite.id}
                        className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-3 text-[12px] font-medium text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] disabled:opacity-50"
                      >
                        {resendingId === invite.id ? 'Reenviando…' : 'Reenviar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCancelTarget({ id: invite.id, email: invite.email })}
                        className="inline-flex h-8 items-center rounded-[var(--radius-md)] px-3 text-[12px] font-medium text-[var(--color-error-500)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)]"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* invite form */}
          <form onSubmit={handleSendInvite} className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-brand-accent)]/25 bg-[var(--color-bg-surface-subtle)] p-4">
            <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Convidar pessoa</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="invite-label" className="text-[12px]">Quem é essa pessoa?</Label>
                <Input
                  ref={labelInputRef}
                  id="invite-label"
                  placeholder="Esposa, Marido, Sócio…"
                  value={inviteLabel}
                  onChange={(e) => setInviteLabel(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="invite-email" className="text-[12px]">E-mail *</Label>
                <Input
                  id="invite-email"
                  type="email"
                  placeholder="email@exemplo.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                />
              </div>
            </div>
            <p className="flex items-start gap-1.5 text-[11px] leading-[1.4] text-[var(--color-text-tertiary)]">
              <svg viewBox="0 0 12 12" className="mt-px h-3 w-3 shrink-0" fill="none"><circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1" /><path d="M6 5.5v3M6 3.5v.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" /></svg>
              O nome informado será usado como saudação no e-mail de convite.
            </p>
            {inviteError && <p className="text-[12px] text-[var(--color-text-error)]">{inviteError}</p>}
            <div className="flex justify-end">
              <Button type="submit" size="sm" disabled={createInviteMut.isPending}>
                {createInviteMut.isPending ? 'Enviando…' : 'Enviar convite'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* modal cancelar convite */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-900)]/50 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-6 shadow-[var(--shadow-xl)]" style={{ animation: 'prumum-fade-up 200ms cubic-bezier(0.2, 0.7, 0.2, 1) both' }}>
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-error-100)] text-[var(--color-error-700)]">
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none"><circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" /><path d="M8 3v6M8 11.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
              </div>
              <div>
                <h3 className="font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">Cancelar convite</h3>
                <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                  Tem certeza que deseja cancelar o convite para <span className="font-medium text-[var(--color-text-primary)]">{cancelTarget.email}</span>?
                </p>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setCancelTarget(null)} disabled={cancelInviteMut.isPending}>Voltar</Button>
              <button type="button" onClick={handleCancelInvite} disabled={cancelInviteMut.isPending} className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-error-500)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--color-error-700)] disabled:opacity-60">
                {cancelInviteMut.isPending ? 'Cancelando…' : 'Cancelar convite'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
