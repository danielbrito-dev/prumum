'use client';

import { useState, type FormEvent } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';

export function RecoverForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      const { error: authError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/redefinir-senha`,
      });
      if (authError) {
        setError(translateAuthError(authError.message));
        setLoading(false);
        return;
      }
      setSent(true);
      setLoading(false);
    } catch {
      setError(
        'Não foi possível processar agora. Tente novamente em instantes ou escreva para contato@prumum.com.',
      );
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-6">
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-success-100)] text-[var(--color-success-700)]"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path
                d="M2 4l1 0 11 0M2 4v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V4M2 4l6 5 6-5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <p className="technical-label" style={{ color: 'var(--color-success-700)' }}>
              Link enviado
            </p>
            <p className="mt-1 text-[15px] font-medium text-[var(--color-text-primary)]">
              Verifique seu e-mail
            </p>
            <p className="mt-1 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
              Enviamos um link para{' '}
              <span className="font-medium text-[var(--color-text-primary)]">
                {email}
              </span>
              . Clique no link para criar uma nova senha. Confira também a caixa de
              spam.
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--color-border-default)] pt-4">
          <p className="text-[12.5px] text-[var(--color-text-tertiary)]">
            Não recebeu? Aguarde alguns minutos.
          </p>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setError(null);
            }}
            className="text-[12.5px] font-medium text-[var(--color-text-primary)] transition-colors hover:text-[var(--color-brand-accent)]"
          >
            Reenviar
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <label
          htmlFor="email"
          className="text-[13px] font-medium text-[var(--color-text-primary)]"
        >
          E-mail cadastrado
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="voce@escritorio.com"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={Boolean(error)}
          className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none aria-[invalid=true]:border-[var(--color-border-error)]"
        />
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]"
        >
          <svg viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0" fill="none">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
            <path
              d="M8 4.5v4M8 11v.01"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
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
            Enviando…
          </>
        ) : (
          <>
            Enviar link de recuperação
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

function Spinner() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none" aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.6" />
      <path
        d="M14 8a6 6 0 0 0-6-6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Muitas tentativas. Aguarde alguns minutos antes de tentar de novo.';
  }
  if (m.includes('user not found') || m.includes('not registered')) {
    // Por segurança, não confirmamos se o e-mail existe — fingimos sucesso.
    return 'Se o e-mail estiver cadastrado, você receberá o link em alguns minutos.';
  }
  if (m.includes('network') || m.includes('failed to fetch')) {
    return 'Sem conexão com o servidor. Verifique sua internet e tente novamente.';
  }
  return message;
}
