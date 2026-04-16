'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { trpc } from '@/lib/trpc/client';

export function CompanyForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [cnpjTaken, setCnpjTaken] = useState(false);

  const createCompany = trpc.auth.createCompany.useMutation({
    onSuccess: () => {
      router.push('/painel');
      router.refresh();
    },
    onError: (err) => {
      if (err.message === 'CNPJ_ALREADY_EXISTS') {
        setCnpjTaken(true);
        setError(null);
      } else {
        setError(err.message || 'Não foi possível criar a empresa agora. Tente novamente.');
      }
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Informe o nome da empresa.');
      return;
    }

    const cleanCnpj = cnpj.replace(/\D/g, '');
    if (cleanCnpj && !isValidCnpj(cleanCnpj)) {
      setError('CNPJ inválido. Verifique os dígitos e tente novamente.');
      return;
    }

    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone && (cleanPhone.length < 10 || cleanPhone.length > 11)) {
      setError('Telefone inválido. Use DDD + número (10 ou 11 dígitos).');
      return;
    }

    createCompany.mutate({
      name: name.trim(),
      cnpj: cleanCnpj ? formatCnpj(cleanCnpj) : undefined,
      phone: cleanPhone ? formatPhone(cleanPhone) : undefined,
    });
  }

  const loading = createCompany.isPending;

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <Field
        id="name"
        label="Nome da empresa"
        placeholder="Estúdio de Arquitetura"
        required
        value={name}
        onChange={setName}
        autoFocus
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Field
          id="cnpj"
          label="CNPJ"
          placeholder="00.000.000/0000-00"
          optional
          value={cnpj}
          onChange={(v) => { setCnpj(maskCnpj(v)); setCnpjTaken(false); }}
          maxLength={18}
        />
        <Field
          id="phone"
          label="Telefone"
          placeholder="(81) 9 0000-0000"
          type="tel"
          autoComplete="tel"
          optional
          value={phone}
          onChange={(v) => setPhone(maskPhone(v))}
          maxLength={16}
        />
      </div>

      {cnpjTaken && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-warning-500)]/30 bg-[var(--color-warning-100)] p-5 text-[14px] leading-[1.55] text-[var(--color-warning-700)]"
        >
          <div className="flex items-start gap-3">
            <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
              <path d="M8 4.5v4M8 11v.01" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
            <div>
              <p className="font-medium text-[var(--color-text-primary)]">
                Esse CNPJ já está cadastrado.
              </p>
              <p className="mt-1">
                Uma empresa com esse CNPJ já existe no Prumum. Se você faz parte
                desse escritório, peça a um administrador para te enviar um convite.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--color-warning-500)]/20 pt-3">
            <a
              href="mailto:contato@prumum.com?subject=Ajuda%20com%20CNPJ%20duplicado"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-text-primary)] transition-colors hover:text-[var(--color-brand-accent)]"
            >
              Falar com o suporte
              <svg viewBox="0 0 12 12" className="h-3 w-3">
                <path
                  d="M3 6h6M6.5 3.5l2.5 2.5-2.5 2.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </a>
          </div>
        </div>
      )}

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

      <button
        type="submit"
        disabled={loading}
        className="group mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-5 text-[14px] font-medium text-[var(--color-text-inverse)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-px hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_88%,black)] hover:shadow-[var(--shadow-md)] disabled:pointer-events-none disabled:opacity-60"
      >
        {loading ? (
          <>
            <Spinner />
            Criando empresa…
          </>
        ) : (
          <>
            Criar empresa e entrar
            <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5">
              <path
                d="M3 6h6M6.5 3.5l2.5 2.5-2.5 2.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </>
        )}
      </button>
    </form>
  );
}

function Field({
  id,
  label,
  placeholder,
  type = 'text',
  autoComplete,
  required,
  optional,
  value,
  onChange,
  autoFocus,
  maxLength,
}: {
  id: string;
  label: string;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  optional?: boolean;
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
  maxLength?: number;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="flex items-baseline justify-between text-[13px] font-medium text-[var(--color-text-primary)]">
        <span>{label}</span>
        {optional && (
          <span className="text-[11.5px] font-normal text-[var(--color-text-tertiary)]">
            opcional
          </span>
        )}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus={autoFocus}
        maxLength={maxLength}
        className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
      />
    </div>
  );
}

function Spinner() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/* ─── Máscaras ────────────────────────────────────────────────────── */

/** Máscara de CNPJ: 00.000.000/0000-00 */
function maskCnpj(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 14);
  if (d.length <= 2) return d;
  if (d.length <= 5) return `${d.slice(0, 2)}.${d.slice(2)}`;
  if (d.length <= 8) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5)}`;
  if (d.length <= 12) return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8)}`;
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

/** Máscara de telefone BR: (81) 9 0000-0000 ou (81) 0000-0000 */
function maskPhone(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : '';
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
}

/** Formata CNPJ limpo (14 dígitos) pra XX.XXX.XXX/XXXX-XX */
function formatCnpj(d: string): string {
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12)}`;
}

/** Formata telefone limpo (10-11 dígitos) pra (XX) XXXXX-XXXX */
function formatPhone(d: string): string {
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

/**
 * Validação de CNPJ via dígitos verificadores (módulo 11).
 *
 * Algoritmo oficial da Receita Federal:
 * 1. Primeiro dígito verificador: soma ponderada dos 12 primeiros dígitos
 *    com pesos [5,4,3,2,9,8,7,6,5,4,3,2], módulo 11. Se resto < 2, dígito = 0;
 *    senão, dígito = 11 - resto.
 * 2. Segundo dígito verificador: soma ponderada dos 13 primeiros dígitos
 *    com pesos [6,5,4,3,2,9,8,7,6,5,4,3,2], módulo 11. Mesma regra.
 */
function isValidCnpj(raw: string): boolean {
  const d = raw.replace(/\D/g, '');
  if (d.length !== 14) return false;

  // Rejeita CNPJs com todos os dígitos iguais (ex: 00.000.000/0000-00)
  if (/^(\d)\1{13}$/.test(d)) return false;

  const digits = d.split('').map(Number);

  const calcDigit = (slice: number[], weights: number[]): number => {
    const sum = slice.reduce((acc, n, i) => acc + n * weights[i]!, 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

  const d1 = calcDigit(digits.slice(0, 12), w1);
  if (digits[12] !== d1) return false;

  const d2 = calcDigit(digits.slice(0, 13), w2);
  if (digits[13] !== d2) return false;

  return true;
}
