'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

export function ClientCreateForm({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [document, setDocument] = useState('');
  const [error, setError] = useState<string | null>(null);

  const createClient = trpc.clients.create.useMutation({
    onSuccess: () => {
      router.push('/painel/clientes');
      router.refresh();
    },
    onError: (err) => {
      setError(err.message || 'Não foi possível cadastrar o cliente agora. Tente novamente.');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('O nome do cliente deve ter ao menos 2 caracteres.');
      return;
    }

    createClient.mutate({
      companyId,
      name: name.trim(),
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      document: document.trim() || undefined,
    });
  }

  const loading = createClient.isPending;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      {/* Nome do cliente */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="name" className="flex items-baseline justify-between">
          <span>Nome do cliente</span>
        </Label>
        <Input
          id="name"
          name="name"
          type="text"
          placeholder="Ex: João Silva ou Construtora Horizonte"
          autoComplete="name"
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      {/* E-mail + Telefone side by side on desktop */}
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email" className="flex items-baseline justify-between">
            <span>E-mail</span>
            <span className="text-[var(--color-text-tertiary)] text-[11px]">opcional</span>
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="cliente@exemplo.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="phone" className="flex items-baseline justify-between">
            <span>Telefone</span>
            <span className="text-[var(--color-text-tertiary)] text-[11px]">opcional</span>
          </Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            placeholder="(81) 9 0000-0000"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      {/* CPF/CNPJ */}
      <div className="flex flex-col gap-2">
        <Label htmlFor="document" className="flex items-baseline justify-between">
          <span>CPF / CNPJ</span>
          <span className="text-[var(--color-text-tertiary)] text-[11px]">opcional</span>
        </Label>
        <Input
          id="document"
          name="document"
          type="text"
          placeholder="000.000.000-00 ou 00.000.000/0000-00"
          value={document}
          onChange={(e) => setDocument(e.target.value)}
        />
      </div>

      {/* Inline error */}
      {error && (
        <p role="alert" className="text-[13px] text-[var(--color-text-error)]">
          {error}
        </p>
      )}

      {/* Footer actions */}
      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando…' : 'Cadastrar cliente'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push('/painel/clientes')}
          disabled={loading}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
