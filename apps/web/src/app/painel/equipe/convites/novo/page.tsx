'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Input, Label, Select } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

const roleOptions = [
  { value: 'member', label: 'Membro' },
  { value: 'manager', label: 'Gerente' },
  { value: 'admin', label: 'Administrador' },
];

export default function NovoConvitePage() {
  const router = useRouter();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id ?? null;

  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState<string | null>(null);

  const createInvite = trpc.invites.createTeam.useMutation({
    onSuccess: () => {
      router.push('/painel/equipe/convites');
      router.refresh();
    },
    onError: (err) => setError(err.message),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setError('Informe o e-mail.');
      return;
    }
    setError(null);
    createInvite.mutate({
      companyId: companyId!,
      email: email.trim(),
      role: role as 'admin' | 'manager' | 'member',
    });
  }

  const loading = createInvite.isPending;

  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
          <li>
            <Link
              href="/painel/equipe"
              className="transition-colors hover:text-[var(--color-text-primary)]"
            >
              Equipe
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href="/painel/equipe/convites"
              className="transition-colors hover:text-[var(--color-text-primary)]"
            >
              Convites
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-[var(--color-text-secondary)]">Novo</li>
        </ol>
      </nav>

      {/* Header */}
      <header className="flex flex-col gap-1.5">
        <h1 className="font-[var(--font-display)] text-[24px] font-semibold leading-tight text-[var(--color-text-primary)] md:text-[32px]">
          Novo convite
        </h1>
        <p className="text-[var(--color-text-secondary)]">
          Envie um convite para adicionar uma pessoa à equipe.
        </p>
      </header>

      {/* Form */}
      <form onSubmit={onSubmit} className="flex max-w-[640px] flex-col gap-6" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">E-mail *</Label>
          <Input
            id="email"
            type="email"
            placeholder="email@exemplo.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="role">Papel *</Label>
          <Select
            id="role"
            options={roleOptions}
            value={role}
            onChange={setRole}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]"
          >
            <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
          <Button type="submit" disabled={loading || !companyId}>
            {loading ? 'Enviando…' : 'Enviar convite'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push('/painel/equipe/convites')}
          >
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
