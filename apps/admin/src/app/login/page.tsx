'use client';

import { useState, type FormEvent } from 'react';
import { createBrowserSupabase } from '@/lib/supabase/browser';

export default function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabase();
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) { setError('Credenciais inválidas.'); setLoading(false); return; }
      window.location.href = '/';
    } catch {
      setError('Erro ao conectar.');
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--color-bg-canvas)] px-4">
      <div className="w-full max-w-[380px]">
        <h1 className="font-[var(--font-display)] text-[24px] font-semibold text-[var(--color-text-primary)]">
          Prumum Admin
        </h1>
        <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">Acesso restrito.</p>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4" noValidate>
          <input type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)}
            className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none" />
          <input type="password" placeholder="Senha" required value={password} onChange={(e) => setPassword(e.target.value)}
            className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 text-[14px] text-[var(--color-text-primary)] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-border-focus)] focus:outline-none" />
          {error && <p className="text-[13px] text-[var(--color-text-error)]">{error}</p>}
          <button type="submit" disabled={loading}
            className="h-11 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] text-[14px] font-medium text-[var(--color-text-inverse)] disabled:opacity-60">
            {loading ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
