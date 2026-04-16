'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import {
  AddressFields,
  EMPTY_ADDRESS,
  isAddressComplete,
  type AddressData,
} from '@/components/forms/address-fields';

export function ClientCreateForm({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [birthday, setBirthday] = useState('');
  const [billing, setBilling] = useState<AddressData>(EMPTY_ADDRESS);
  const [phone, setPhone] = useState('');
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
      setError('Informe o nome completo do cliente.');
      return;
    }

    const cleanCpf = cpf.replace(/\D/g, '');
    if (!isValidCpf(cleanCpf)) {
      setError('CPF inválido. Verifique os dígitos.');
      return;
    }

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Informe um e-mail válido.');
      return;
    }

    if (!birthday) {
      setError('Informe a data de aniversário.');
      return;
    }

    if (!isAddressComplete(billing)) {
      setError('Preencha todos os campos do endereço de cobrança.');
      return;
    }

    createClient.mutate({
      companyId,
      name: name.trim(),
      document: formatCpf(cleanCpf),
      email: email.trim(),
      birthday,
      billing,
      phone: phone.replace(/\D/g, '').length >= 10 ? maskPhone(phone) : undefined,
    });
  }

  const loading = createClient.isPending;

  return (
    <form onSubmit={onSubmit} className="flex max-w-[560px] flex-col gap-6" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome completo *</Label>
        <Input
          id="name"
          placeholder="Nome completo do cliente"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="cpf">CPF *</Label>
          <Input
            id="cpf"
            placeholder="000.000.000-00"
            required
            value={cpf}
            onChange={(e) => setCpf(maskCpf(e.target.value))}
            maxLength={14}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="birthday">Data de aniversário *</Label>
          <Input
            id="birthday"
            type="date"
            required
            value={birthday}
            onChange={(e) => setBirthday(e.target.value)}
          />
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">E-mail *</Label>
          <Input
            id="email"
            type="email"
            placeholder="cliente@email.com"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="phone">
            Telefone{' '}
            <span className="text-[11px] text-[var(--color-text-tertiary)]">opcional</span>
          </Label>
          <Input
            id="phone"
            type="tel"
            placeholder="(81) 9 0000-0000"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(maskPhone(e.target.value))}
            maxLength={16}
          />
        </div>
      </div>

      <div className="border-t border-[var(--color-border-default)] pt-5">
        <AddressFields
          value={billing}
          onChange={setBilling}
          prefix="billing"
          label="Endereço de cobrança"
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

      <p className="text-[12px] text-[var(--color-text-tertiary)]">
        * Campos obrigatórios para elaboração do contrato.
      </p>

      <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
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

/* ─── Máscaras + Validação CPF ────────────────────────────────────── */

function maskCpf(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function formatCpf(d: string): string {
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

function maskPhone(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
}

function isValidCpf(raw: string): boolean {
  const d = raw.replace(/\D/g, '');
  if (d.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(d)) return false;
  const digits = d.split('').map(Number);
  const calcDigit = (slice: number[], factor: number): number => {
    const sum = slice.reduce((acc, n, i) => acc + n * (factor - i), 0);
    const rest = (sum * 10) % 11;
    return rest >= 10 ? 0 : rest;
  };
  const d1 = calcDigit(digits.slice(0, 9), 10);
  if (digits[9] !== d1) return false;
  const d2 = calcDigit(digits.slice(0, 10), 11);
  if (digits[10] !== d2) return false;
  return true;
}
