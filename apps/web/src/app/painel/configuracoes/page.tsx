'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

export default function ConfiguracoesPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const { data: company, isLoading: loadingCompany } = trpc.companies.get.useQuery(
    { companyId: companyId! },
    { enabled: !!companyId },
  );

  const { data: me } = trpc.auth.me.useQuery();

  /* Determina se o usuário atual é owner */
  const myMembership = me?.memberships?.find(
    (m) => (m.company as unknown as { id: string } | null)?.id === companyId && m.status === 'active',
  );
  const isOwner = myMembership?.role === 'owner';

  /* ── estado do formulário ─────────────────────────────── */

  const [name, setName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (company && !initialized) {
      setName(company.name ?? '');
      setCnpj(company.cnpj ?? '');
      setPhone(company.phone ?? '');
      setInitialized(true);
    }
  }, [company, initialized]);

  /* ── mutation ──────────────────────────────────────────── */

  const utils = trpc.useUtils();
  const updateCompany = trpc.companies.update.useMutation({
    onSuccess: () => {
      setSavedMessage(true);
      setTimeout(() => setSavedMessage(false), 2000);
      utils.companies.get.invalidate();
      utils.companies.listMine.invalidate();
    },
    onError: (err) => setError(err.message),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!companyId) return;

    if (name.trim().length < 2) {
      setError('O nome da empresa deve ter pelo menos 2 caracteres.');
      return;
    }

    updateCompany.mutate({
      companyId,
      name: name.trim(),
      cnpj: cnpj.trim() || null,
      phone: phone.trim() || null,
    });
  }

  const isLoading = !companyId || loadingCompany;
  const saving = updateCompany.isPending;

  /* ── loading skeleton ─────────────────────────────────── */

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <div className="h-3 w-28 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-8 w-64 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
          <div className="h-4 w-48 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
        </div>
        <div className="mt-4 flex flex-col gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col gap-2">
              <div className="h-4 w-32 animate-pulse rounded-[var(--radius-sm)] bg-[var(--color-bg-surface-subtle)]" />
              <div className="h-11 animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-6">
      {/* header */}
      <Reveal>
        <header className="flex flex-col gap-1.5">
          <p className="technical-label">Configurações</p>
          <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
            Configuracoes
          </h1>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Dados cadastrais da empresa.
          </p>
        </header>
      </Reveal>

      {/* aviso para não-owners */}
      {!isOwner && (
        <Reveal delay={40}>
          <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
            <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-text-tertiary)]" fill="none">
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <p className="text-[13px] leading-[1.5] text-[var(--color-text-secondary)]">
              Apenas o proprietário da empresa pode editar estas configurações.
            </p>
          </div>
        </Reveal>
      )}

      {/* formulário */}
      <Reveal delay={isOwner ? 40 : 80}>
        <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Nome da empresa *</Label>
            <Input
              id="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={!isOwner}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="cnpj">CNPJ</Label>
            <Input
              id="cnpj"
              value={cnpj}
              onChange={(e) => setCnpj(e.target.value)}
              disabled={!isOwner}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="phone">Telefone</Label>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              disabled={!isOwner}
            />
          </div>

          {error && (
            <div className="flex items-start gap-3 rounded-[var(--radius-lg)] border border-[var(--color-error-200)] bg-[var(--color-error-100)] p-4">
              <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-error-700)]" fill="none">
                <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.2" />
                <path d="M8 5v3.5M8 10.5v.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
              </svg>
              <p className="text-[13px] leading-[1.5] text-[var(--color-error-700)]">{error}</p>
            </div>
          )}

          {isOwner && (
            <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
              <Button type="submit" disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar alterações'}
              </Button>
              {savedMessage && (
                <span className="flex items-center gap-1.5 text-[13px] text-[var(--color-text-success)]">
                  <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                    <path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Salvo!
                </span>
              )}
            </div>
          )}
        </form>
      </Reveal>
    </div>
  );
}
