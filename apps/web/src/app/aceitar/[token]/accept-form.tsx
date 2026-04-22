'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Badge, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { createBrowserSupabase } from '@/lib/supabase/browser';

/* ─── Role labels & tones ──────────────────────────────────────────────── */

const roleLabel: Record<string, string> = {
  owner: 'Proprietario',
  admin: 'Administrador',
  manager: 'Gerente',
  member: 'Membro',
};

const roleTone: Record<string, 'brand' | 'info' | 'warning' | 'neutral'> = {
  owner: 'brand',
  admin: 'info',
  manager: 'warning',
  member: 'neutral',
};

/* ─── Component ────────────────────────────────────────────────────────── */

export function AcceptForm({ token }: { token: string }) {
  const router = useRouter();
  const preview = trpc.invites.preview.useQuery({ token });
  const acceptMut = trpc.invites.accept.useMutation();

  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /* ── Loading skeleton ─────────────────────────────────────────────── */
  if (preview.isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <div className="h-5 w-36 animate-pulse rounded bg-[var(--color-bg-surface-subtle)]" />
        <div className="h-9 w-64 animate-pulse rounded bg-[var(--color-bg-surface-subtle)]" />
        <div className="h-4 w-48 animate-pulse rounded bg-[var(--color-bg-surface-subtle)]" />
        <div className="mt-4 h-11 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
        <div className="h-11 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
        <div className="h-11 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-surface-subtle)]" />
      </div>
    );
  }

  /* ── Error states ─────────────────────────────────────────────────── */
  if (preview.error) {
    const code = preview.error.data?.code;
    const msg = preview.error.message;

    let title = 'Convite não encontrado';
    let body =
      'O link pode estar incorreto ou o convite não existe. Verifique com quem enviou.';

    if (code === 'BAD_REQUEST' && msg.includes('expirou')) {
      title = 'Este convite expirou';
      body = 'Solicite um novo convite ao administrador do escritório.';
    } else if (code === 'BAD_REQUEST' && msg.includes('aceito')) {
      title = 'Este convite já foi aceito';
      body = 'Se você já tem acesso, faça login normalmente.';
    } else if (code === 'BAD_REQUEST' && msg.includes('cancelado')) {
      title = 'Este convite foi cancelado';
      body = 'Um novo convite pode ter sido enviado para o seu e-mail — verifique sua caixa de entrada.';
    }

    return (
      <div className="flex flex-col items-center text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-error-100)]">
          <svg
            viewBox="0 0 24 24"
            className="h-6 w-6 text-[var(--color-error-500)]"
            fill="none"
          >
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <path
              d="M12 7v6M12 16v.01"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </div>
        <h2 className="mt-5 font-[var(--font-display)] text-[22px] font-semibold text-[var(--color-text-primary)]">
          {title}
        </h2>
        <p className="mt-2 max-w-[320px] text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
          {body}
        </p>
        <Link
          href="/entrar"
          className="group mt-6 inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--color-text-primary)]"
        >
          <span className="relative">
            Ir para o login
            <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
          </span>
          <svg
            viewBox="0 0 12 12"
            className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5"
          >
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
    );
  }

  const invite = preview.data;
  if (!invite) return null;

  // O tipo manual do DB nao define relationships, entao o Postgrest infere
  // SelectQueryError. Sabemos que a API retorna { name, slug } e { name }.
  const companyName =
    (invite.company as unknown as { name: string } | null)?.name ?? 'Empresa';
  const clientName =
    (invite.client as unknown as { name: string } | null)?.name ?? undefined;
  const isTeam = invite.kind === 'team';

  /* ── Submit ───────────────────────────────────────────────────────── */
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (confirmPassword && password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setLoading(true);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
    const isSignup = Boolean(name.trim() && confirmPassword);

    try {
      const supabase = createBrowserSupabase();
      const email = invite!.email;

      if (isSignup) {
        // FLUXO 1: Criar conta + aceitar — tudo server-side
        const res = await fetch(`${apiUrl}/trpc/invites.acceptWithSignup`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ json: { token, name: name.trim(), password } }),
        });

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          const msg = body?.error?.json?.message ?? 'Erro ao criar conta.';
          setError(msg);
          setLoading(false);
          return;
        }

        const body = await res.json();
        const result = body?.result?.data?.json;

        // Conta criada + convite aceito. Fazer login no browser.
        const { error: loginErr } = await supabase.auth.signInWithPassword({ email, password });
        if (loginErr) {
          setError('Conta criada com sucesso! Faça login para acessar.');
          setLoading(false);
          return;
        }

        if (result?.kind === 'team') {
          window.location.href = '/painel';
        } else {
          window.location.href = '/cliente';
        }
      } else {
        // FLUXO 2: Já tem conta — login + aceitar
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
        if (signInError) {
          setError('E-mail ou senha incorretos. Se ainda não tem conta, preencha o nome e a confirmação de senha.');
          setLoading(false);
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          setError('Erro de autenticação. Tente novamente.');
          setLoading(false);
          return;
        }

        const res = await fetch(`${apiUrl}/trpc/invites.accept`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ json: { token } }),
        });

        if (!res.ok) {
          const body = await res.json().catch(() => null);
          setError(body?.error?.json?.message ?? 'Erro ao aceitar convite.');
          setLoading(false);
          return;
        }

        const body = await res.json();
        const kind = body?.result?.data?.json?.kind;

        if (kind === 'team') {
          window.location.href = '/painel';
        } else {
          window.location.href = '/cliente';
        }
      }
    } catch (err) {
      setError(err instanceof Error ? translateAuthError(err.message) : 'Erro inesperado.');
      setLoading(false);
    }
  }

  return (
    <>
      <p className="technical-label">Convite</p>
      <h2 className="mt-3 font-[var(--font-display)] text-[28px] font-semibold tracking-[-0.015em] text-[var(--color-text-primary)] md:text-[32px]">
        Convite de {companyName}
      </h2>

      <div className="mt-3 flex items-center gap-2">
        {isTeam && invite.role ? (
          <>
            <span className="text-[14px] text-[var(--color-text-secondary)]">
              Papel:
            </span>
            <Badge tone={roleTone[invite.role] ?? 'neutral'}>
              {roleLabel[invite.role] ?? invite.role}
            </Badge>
          </>
        ) : (
          <>
            <span className="text-[14px] text-[var(--color-text-secondary)]">
              Acesso:
            </span>
            <Badge tone="success">Portal do cliente</Badge>
            {clientName && (
              <span className="text-[14px] text-[var(--color-text-secondary)]">
                &mdash; {clientName}
              </span>
            )}
          </>
        )}
      </div>

      <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-5" noValidate>
        {/* Nome (para criacao de conta) */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="name" className="text-[13px]">
            Nome completo
          </Label>
          <Input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Seu nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <p className="text-[12px] text-[var(--color-text-tertiary)]">
            Preencha apenas se ainda não tem conta.
          </p>
        </div>

        {/* Email (readonly) */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="email" className="text-[13px]">
            E-mail
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            value={invite.email}
            readOnly
            className="cursor-not-allowed bg-[var(--color-bg-disabled)] text-[var(--color-text-tertiary)]"
          />
        </div>

        {/* Senha */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="password" className="text-[13px]">
            Senha
          </Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="••••••••"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-11"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
              className="absolute right-1 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
        </div>

        {/* Confirmar senha */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="confirm-password" className="text-[13px]">
            Confirmar senha
          </Label>
          <Input
            id="confirm-password"
            name="confirm-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <p className="text-[12px] text-[var(--color-text-tertiary)]">
            Preencha apenas se está criando uma nova conta.
          </p>
        </div>

        {/* Error card */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-error-500)]/30 bg-[var(--color-error-100)] px-4 py-3 text-[13.5px] leading-[1.5] text-[var(--color-error-700)]"
          >
            <svg
              viewBox="0 0 16 16"
              className="mt-0.5 h-4 w-4 shrink-0"
              fill="none"
            >
              <circle
                cx="8"
                cy="8"
                r="7"
                stroke="currentColor"
                strokeWidth="1.2"
              />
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

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="group mt-1 inline-flex h-11 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-5 text-[14px] font-medium text-[var(--color-text-inverse)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-px hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_88%,black)] hover:shadow-[var(--shadow-md)] disabled:pointer-events-none disabled:opacity-60"
        >
          {loading ? (
            <>
              <Spinner />
              Processando...
            </>
          ) : (
            <>
              {name.trim() ? 'Aceitar e criar conta' : 'Aceitar e entrar'}
              <svg
                viewBox="0 0 12 12"
                className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5"
              >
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

      <p className="mt-8 text-center text-[12.5px] leading-[1.5] text-[var(--color-text-tertiary)]">
        Ao continuar, você concorda com os{' '}
        <Link
          href="/termos-de-uso"
          className="text-[var(--color-text-secondary)] underline decoration-[var(--color-border-strong)] underline-offset-2 transition-colors hover:decoration-[var(--color-brand-accent)]"
        >
          termos de uso
        </Link>{' '}
        e a{' '}
        <Link
          href="/politica-de-privacidade"
          className="text-[var(--color-text-secondary)] underline decoration-[var(--color-border-strong)] underline-offset-2 transition-colors hover:decoration-[var(--color-brand-accent)]"
        >
          politica de privacidade
        </Link>
        .
      </p>
    </>
  );
}

/* ─── Helper icons ───────────────────────────────────────────────────── */

function EyeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      aria-hidden="true"
    >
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
    <svg
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      aria-hidden="true"
    >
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
    <svg
      viewBox="0 0 16 16"
      className="h-3.5 w-3.5 animate-spin"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="8"
        cy="8"
        r="6"
        stroke="currentColor"
        strokeOpacity="0.25"
        strokeWidth="1.6"
      />
      <path
        d="M14 8a6 6 0 0 0-6-6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* ─── Auth error translator ──────────────────────────────────────────── */

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login') || m.includes('invalid credentials')) {
    return 'E-mail ou senha incorretos. Tente novamente.';
  }
  if (m.includes('email not confirmed')) {
    return 'Confirme seu e-mail antes de entrar. Verifique sua caixa de entrada.';
  }
  if (m.includes('already registered') || m.includes('user already')) {
    return 'Este e-mail ja possui uma conta. Use a senha existente para entrar.';
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Muitas tentativas. Aguarde alguns segundos antes de tentar de novo.';
  }
  if (m.includes('network') || m.includes('failed to fetch')) {
    return 'Sem conexão com o servidor. Verifique sua internet e tente novamente.';
  }
  if (m.includes('não corresponde') || m.includes('nao corresponde')) {
    return 'O e-mail da sua conta não corresponde ao convite.';
  }
  return message;
}
