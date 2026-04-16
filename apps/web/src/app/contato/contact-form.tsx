'use client';

import { useActionState } from 'react';
import { submitContact, type ContactActionResult } from './actions';

const officeSizes = [
  { value: 'solo', label: 'Autônomo / solo' },
  { value: '2-5', label: '2 a 5 pessoas' },
  { value: '6-15', label: '6 a 15 pessoas' },
  { value: '16-30', label: '16 a 30 pessoas' },
  { value: '30+', label: 'Mais de 30' },
] as const;

export function ContactForm() {
  const [state, formAction, pending] = useActionState<ContactActionResult | null, FormData>(
    submitContact,
    null,
  );

  if (state?.ok) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-8">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          <p className="technical-label" style={{ color: 'var(--color-brand-accent)' }}>
            Recebido
          </p>
        </div>
        <h3 className="mt-5 font-[var(--font-display)] text-[24px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Mensagem enviada.
        </h3>
        <p className="mt-3 max-w-[480px] text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)]">
          Obrigado pelo contato. Retornamos em até 1 dia útil com os próximos passos
          da conversa.
        </p>
      </div>
    );
  }

  const fieldErrors = !state?.ok ? state?.fieldErrors ?? {} : {};

  return (
    <form action={formAction} className="grid gap-6" noValidate>
      {/* honeypot — escondido para humanos, visível para bots */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 overflow-hidden"
      >
        <label htmlFor="honeypot">Não preencha</label>
        <input id="honeypot" name="honeypot" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Field
          name="name"
          label="Nome"
          placeholder="Seu nome completo"
          autoComplete="name"
          required
          error={fieldErrors.name}
        />
        <Field
          name="email"
          label="E-mail"
          type="email"
          placeholder="voce@escritorio.com"
          autoComplete="email"
          required
          error={fieldErrors.email}
        />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Field
          name="office"
          label="Nome do escritório"
          placeholder="Nome do escritório"
          required
          error={fieldErrors.office}
        />

        <div className="flex flex-col gap-2">
          <label
            htmlFor="size"
            className="text-[13px] font-medium text-[var(--color-text-primary)]"
          >
            Tamanho do escritório
          </label>
          <select
            id="size"
            name="size"
            required
            defaultValue=""
            aria-invalid={Boolean(fieldErrors.size)}
            className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 text-[14.5px] text-[var(--color-text-primary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none aria-[invalid=true]:border-[var(--color-border-error)]"
          >
            <option value="" disabled>
              Selecione
            </option>
            {officeSizes.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          {fieldErrors.size && <FieldError message={fieldErrors.size} />}
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="message"
          className="text-[13px] font-medium text-[var(--color-text-primary)]"
        >
          Mensagem{' '}
          <span className="text-[var(--color-text-tertiary)]">(opcional)</span>
        </label>
        <textarea
          id="message"
          name="message"
          rows={5}
          placeholder="Conte brevemente o contexto da sua operação e o que procura hoje."
          className="resize-y rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 text-[14.5px] leading-[1.55] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
        />
      </div>

      {!state?.ok && state?.error && !Object.keys(fieldErrors).length && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] border border-[var(--color-error-500)] bg-[var(--color-error-100)] px-4 py-3 text-[14px] text-[var(--color-error-700)]"
        >
          {state.error}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border-default)] pt-6">
        <p className="text-[13px] text-[var(--color-text-tertiary)]">
          Retornamos em até 1 dia útil.
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-5 text-[14px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_88%,black)] disabled:opacity-60"
        >
          {pending ? 'Enviando…' : 'Enviar contato'}
          {!pending && (
            <svg viewBox="0 0 12 12" className="h-3 w-3" aria-hidden="true">
              <path
                d="M3 6h6M6.5 3.5l2.5 2.5-2.5 2.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </button>
      </div>
    </form>
  );
}

function Field({
  name,
  label,
  placeholder,
  type = 'text',
  autoComplete,
  required,
  error,
}: {
  name: string;
  label: string;
  placeholder?: string;
  type?: string;
  autoComplete?: string;
  required?: boolean;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={name}
        className="text-[13px] font-medium text-[var(--color-text-primary)]"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        aria-invalid={Boolean(error)}
        className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none aria-[invalid=true]:border-[var(--color-border-error)]"
      />
      {error && <FieldError message={error} />}
    </div>
  );
}

function FieldError({ message }: { message: string }) {
  return (
    <p className="text-[12.5px] text-[var(--color-text-error)]" role="alert">
      {message}
    </p>
  );
}
