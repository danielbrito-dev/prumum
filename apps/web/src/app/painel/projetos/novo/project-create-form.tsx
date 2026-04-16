'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

export function ProjectCreateForm({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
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

    if (address.trim().length < 3) {
      setError('Informe o endereço da obra.');
      return;
    }

    if (!clientId) {
      setError('Selecione um cliente para o projeto.');
      return;
    }

    createProject.mutate({
      companyId,
      clientId,
      name: name.trim(),
      address: address.trim(),
    });
  }

  const loading = createProject.isPending;
  const noClients = !clientsQuery.isLoading && clients.length === 0;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      {/* Nome do projeto */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome do projeto</Label>
        <Input
          id="name"
          name="name"
          type="text"
          placeholder="Ex: Residência Família Oliveira"
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      {/* Endereço da obra */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="address">Endereço da obra *</Label>
        <Input
          id="address"
          name="address"
          type="text"
          placeholder="Rua, número, bairro — cidade/UF"
          required
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
      </div>

      {/* Cliente */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="clientId">Cliente</Label>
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
          <select
            id="clientId"
            name="clientId"
            required
            value={clientId}
            onChange={(e) => setClientId(e.target.value)}
            className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 text-[15px] text-[var(--color-text-primary)] transition-colors focus:border-[var(--color-brand-primary)] focus:outline-none"
          >
            <option value="" disabled>
              Selecione um cliente
            </option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Inline error */}
      {error && (
        <p role="alert" className="text-[13px] text-[var(--color-text-error)]">
          {error}
        </p>
      )}

      {/* Footer actions */}
      <div className="flex items-center gap-3 pt-1">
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
