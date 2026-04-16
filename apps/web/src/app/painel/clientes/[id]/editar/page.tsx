'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import {
  AddressFields,
  EMPTY_ADDRESS,
  isAddressComplete,
  type AddressData,
} from '@/components/forms/address-fields';

export default function EditarClientePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;

  const { data: client, isLoading } = trpc.clients.get.useQuery(
    { id, companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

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

  const updateClient = trpc.clients.update.useMutation({
    onSuccess: () => {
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

    updateClient.mutate({
      id,
      companyId,
      name: name.trim(),
      email: email.trim(),
      document: cpf,
      birthday,
      billing,
      phone: phone || null,
      status,
    });
  }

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
      <nav className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
        <Link href="/painel/clientes" className="hover:text-[var(--color-text-primary)]">Clientes</Link>
        <span>/</span>
        <span className="text-[var(--color-text-secondary)]">Editar</span>
      </nav>

      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Editar cliente
      </h1>
      <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
        {client.name}
      </p>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-6" noValidate>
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
            <Input id="birthday" type="date" required value={birthday} onChange={(e) => setBirthday(e.target.value)} />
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
          <select
            id="status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
            className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 text-[14.5px] text-[var(--color-text-primary)] focus:border-[var(--color-border-focus)] focus:outline-none"
          >
            <option value="active">Ativo</option>
            <option value="inactive">Inativo</option>
          </select>
        </div>

        <div className="border-t border-[var(--color-border-default)] pt-5">
          <AddressFields value={billing} onChange={setBilling} prefix="billing" label="Endereço de cobrança" />
        </div>

        {error && (
          <p role="alert" className="text-[13px] text-[var(--color-text-error)]">{error}</p>
        )}

        <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
          <Button type="submit" disabled={updateClient.isPending}>
            {updateClient.isPending ? 'Salvando…' : 'Salvar alterações'}
          </Button>
          <Button type="button" variant="ghost" onClick={() => router.push('/painel/clientes')}>
            Cancelar
          </Button>
        </div>
      </form>
    </div>
  );
}
