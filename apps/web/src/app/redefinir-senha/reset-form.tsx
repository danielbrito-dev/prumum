'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const MIN_LENGTH = 8;

export function ResetForm() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [hasSession, setHasSession] = useState<boolean | null>(null);

  // O Supabase troca o code do magic link por uma sessão automaticamente
  // quando a página carrega via PKCE. Verificamos se a sessão existe para
  // dar feedback caso o link já tenha expirado.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const supabase = createBrowserSupabase();
        const { data } = await supabase.auth.getSession();
        if (!cancelled) setHasSession(Boolean(data.session));
      } catch {
        if (!cancelled) setHasSession(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const strength = useMemo(() => evaluateStrength(password), [password]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < MIN_LENGTH) {
      setError(`A senha precisa ter pelo menos ${MIN_LENGTH} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError('As senhas não coincidem. Verifique e tente novamente.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createBrowserSupabase();
      const { error: authError } = await supabase.auth.updateUser({ password });
      if (authError) {
        setError(translateAuthError(authError.message));
        setLoading(false);
        return;
      }
      setSuccess(true);
      setLoading(false);
      // pequeno delay para o usuário ver a confirmação antes do redirect
      setTimeout(() => {
        router.push('/painel');
        router.refresh();
      }, 1400);
    } catch {
      setError(
        'Não foi possível atualizar a senha agora. Tente novamente ou escreva para contato@prumum.com.',
      );
      setLoading(false);
    }
  }

  if (success) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-6">
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-success-100)] text-[var(--color-success-700)]"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <path
                d="M3 8.5l3 3L13 4.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
          <div>
            <p className="technical-label" style={{ color: 'var(--color-success-700)' }}>
              Senha atualizada
            </p>
            <p className="mt-1 text-[15px] font-medium text-[var(--color-text-primary)]">
              Tudo pronto.
            </p>
            <p className="mt-1 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
              Estamos te levando para o painel…
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (hasSession === false) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-[var(--color-warning-500)]/30 bg-[var(--color-warning-100)] p-6">
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-surface)] text-[var(--color-warning-700)]"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
              <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.4" />
              <path
                d="M8 4.5v4M8 11v.01"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <p className="technical-label" style={{ color: 'var(--color-warning-700)' }}>
              Link inválido ou expirado
            </p>
            <p className="mt-1 text-[14px] leading-[1.55] text-[var(--color-text-primary)]">
              Esse link não é mais válido. Solicite um novo para continuar.
            </p>
            <Link
              href="/recuperar-senha"
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-4 text-[13.5px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_88%,black)]"
            >
              Solicitar novo link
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
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <label
          htmlFor="password"
          className="text-[13px] font-medium text-[var(--color-text-primary)]"
        >
          Nova senha
        </label>
        <div className="relative">
          <input
            id="password"
            name="password"
            type={show ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            required
            minLength={MIN_LENGTH}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(error)}
            className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 pr-11 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none aria-[invalid=true]:border-[var(--color-border-error)]"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
            className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
          >
            {show ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>

        {/* indicador de força */}
        {password.length > 0 && (
          <div className="mt-1 flex items-center gap-2">
            <div className="flex flex-1 gap-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-1 flex-1 rounded-full transition-colors duration-300"
                  style={{
                    backgroundColor:
                      i < strength.score
                        ? strength.color
                        : 'var(--color-neutral-200)',
                  }}
                />
              ))}
            </div>
            <span
              className="technical-label"
              style={{ color: strength.color }}
            >
              {strength.label}
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label
          htmlFor="confirm"
          className="text-[13px] font-medium text-[var(--color-text-primary)]"
        >
          Confirmar nova senha
        </label>
        <input
          id="confirm"
          name="confirm"
          type={show ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Repita a senha"
          required
          minLength={MIN_LENGTH}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          aria-invalid={Boolean(error)}
          className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14.5px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none aria-[invalid=true]:border-[var(--color-border-error)]"
        />
        {confirm.length > 0 && confirm === password && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] text-[var(--color-success-700)]">
            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
              <path
                d="M2 6l2.5 2.5L10 3"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            As senhas coincidem
          </p>
        )}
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
        disabled={loading || hasSession === null}
        className="group mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-5 text-[14px] font-medium text-[var(--color-text-inverse)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-px hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_88%,black)] hover:shadow-[var(--shadow-md)] disabled:pointer-events-none disabled:opacity-60"
      >
        {loading ? (
          <>
            <Spinner />
            Atualizando…
          </>
        ) : (
          <>
            Atualizar senha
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

/* ─── helpers ─────────────────────────────────────────────────────────── */

function evaluateStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;

  const meta = [
    { label: '', color: 'var(--color-neutral-300)' },
    { label: 'Fraca', color: 'var(--color-error-500)' },
    { label: 'Média', color: 'var(--color-warning-500)' },
    { label: 'Boa', color: 'var(--color-brand-primary)' },
    { label: 'Forte', color: 'var(--color-success-500)' },
  ];
  return { score, ...meta[score]! };
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden="true">
      <path
        d="M4 4l16 16M9.9 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17.4 17.4 0 0 1-3.2 4.2M6.5 6.5C3.6 8.4 2 12 2 12s3.5 7 10 7a10 10 0 0 0 4.6-1.1"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.9 9.9a3 3 0 0 0 4.2 4.2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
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
  if (m.includes('same') && m.includes('password')) {
    return 'A nova senha precisa ser diferente da anterior.';
  }
  if (m.includes('weak') || m.includes('password')) {
    return 'Senha muito fraca. Use mais caracteres ou misture letras e números.';
  }
  if (m.includes('jwt') || m.includes('expired') || m.includes('session')) {
    return 'Sua sessão expirou. Solicite um novo link de recuperação.';
  }
  if (m.includes('network') || m.includes('failed to fetch')) {
    return 'Sem conexão com o servidor. Verifique sua internet e tente novamente.';
  }
  return message;
}
