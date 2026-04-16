'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Combobox, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import {
  AddressFields,
  EMPTY_ADDRESS,
  isAddressComplete,
  type AddressData,
} from '@/components/forms/address-fields';

export function ProjectCreateForm({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [address, setAddress] = useState<AddressData>(EMPTY_ADDRESS);
  const [clientId, setClientId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const clientsQuery = trpc.clients.list.useQuery({ companyId });
  const clients = clientsQuery.data ?? [];

  const createProject = trpc.projects.create.useMutation({
    onSuccess: (data) => {
      router.push(`/painel/projetos/${data.id}`);
      router.refresh();
    },
    onError: (err) => {
      setError(err.message || 'Não foi possível criar o projeto agora. Tente novamente.');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('O nome do projeto deve ter ao menos 2 caracteres.');
      return;
    }

    if (!clientId) {
      setError('Selecione um cliente para o projeto.');
      return;
    }

    if (!isAddressComplete(address)) {
      setError('Preencha todos os campos do endereço da obra.');
      return;
    }

    createProject.mutate({
      companyId,
      clientId,
      name: name.trim(),
      address,
    });
  }

  const loading = createProject.isPending;
  const noClients = !clientsQuery.isLoading && clients.length === 0;

  return (
    <form onSubmit={onSubmit} className="flex max-w-[560px] flex-col gap-6" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome do projeto *</Label>
        <Input
          id="name"
          placeholder="Ex: Residência Família Oliveira"
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="clientId">Cliente *</Label>
        {clientsQuery.isLoading ? (
          <div className="h-11 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
        ) : noClients ? (
          <p className="text-[13px] text-[var(--color-text-secondary)]">
            Cadastre um cliente primeiro na aba{' '}
            <a
              href="/painel/clientes"
              className="underline underline-offset-2 transition-colors hover:text-[var(--color-text-primary)]"
            >
              Clientes
            </a>
            .
          </p>
        ) : (
          <Combobox
            id="clientId"
            options={clients.map((c) => ({
              value: c.id,
              label: c.name,
              sublabel: c.email ?? undefined,
            }))}
            value={clientId}
            onChange={setClientId}
            placeholder="Digite o nome do cliente…"
            emptyMessage="Nenhum cliente encontrado."
          />
        )}
      </div>

      <div className="border-t border-[var(--color-border-default)] pt-5">
        <AddressFields
          value={address}
          onChange={setAddress}
          prefix="address"
          label="Endereço da obra"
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
        <Button type="submit" disabled={loading || noClients}>
          {loading ? 'Salvando…' : 'Criar projeto'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push('/painel/projetos')}
          disabled={loading}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
