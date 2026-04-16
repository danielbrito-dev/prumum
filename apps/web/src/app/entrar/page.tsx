import type { Metadata } from 'next';
import Link from 'next/link';
import { PrumumMark } from '@/components/site/prumum-mark';
import { Reveal } from '@/components/site/reveal';
import { LoginForm } from './login-form';

export const metadata: Metadata = {
  title: 'Entrar',
  description: 'Acesse a área do seu escritório no Prumum.',
  robots: { index: false, follow: false },
};

const features = [
  {
    title: 'Visão única da operação',
    body: 'Comercial, projetos e financeiro num só painel.',
    accent: 'brand',
  },
  {
    title: 'Acesso para o cliente',
    body: 'Compartilhe o andamento via link read-only.',
    accent: 'terracotta',
  },
  {
    title: 'Sem improviso',
    body: 'Padrões consistentes em vez de planilhas dispersas.',
    accent: 'success',
  },
] as const;

const accentColor: Record<'brand' | 'terracotta' | 'success', string> = {
  brand: 'var(--color-brand-primary)',
  terracotta: 'var(--color-brand-accent)',
  success: 'var(--color-success-500)',
};

export default function EntrarPage() {
  return (
    <main className="min-h-dvh bg-[var(--color-bg-canvas)]">
      <div className="grid min-h-dvh md:grid-cols-[1.05fr_1fr]">
        {/* ─── Coluna editorial (esquerda) ─────────────────────────────── */}
        <aside className="relative overflow-hidden border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] md:border-b-0 md:border-r">
          {/* grid de fundo + glow */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.35]"
            style={{
              backgroundImage:
                'linear-gradient(to right, var(--color-border-default) 1px, transparent 1px), linear-gradient(to bottom, var(--color-border-default) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
              maskImage:
                'radial-gradient(ellipse at 30% 30%, black 25%, transparent 80%)',
              WebkitMaskImage:
                'radial-gradient(ellipse at 30% 30%, black 25%, transparent 80%)',
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-40"
            style={{
              background:
                'radial-gradient(ellipse 60% 70% at 25% 30%, color-mix(in oklab, var(--color-brand-accent) 14%, transparent), transparent 70%)',
            }}
            aria-hidden="true"
          />

          <div className="relative flex h-full flex-col justify-between p-8 md:p-14">
            {/* topo: logo */}
            <Link
              href="/"
              aria-label="Voltar para a home"
              className="group inline-flex items-center gap-2.5 self-start"
            >
              <PrumumMark className="h-5 w-5 text-[var(--color-text-primary)]" />
              <span className="font-[var(--font-display)] text-[17px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                Prumum
              </span>
              <span
                aria-hidden="true"
                className="ml-1 inline-flex items-center text-[var(--color-text-tertiary)] opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100"
              >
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
              </span>
            </Link>

            {/* meio: copy + features */}
            <div className="my-12 max-w-[480px] md:my-0">
              <Reveal>
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
                  <p
                    className="technical-label"
                    style={{ color: 'var(--color-brand-accent)' }}
                  >
                    Acesso · Plataforma
                  </p>
                </div>
                <h1 className="mt-6 font-[var(--font-display)] text-[36px] font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--color-text-primary)] md:text-[44px]">
                  Bem-vindo de volta ao seu escritório{' '}
                  <span className="italic font-medium text-[var(--color-text-secondary)]">
                    em prumo.
                  </span>
                </h1>
                <p className="mt-5 max-w-[420px] text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)]">
                  Entre para acompanhar projetos, propostas, contratos e o
                  financeiro do seu escritório em um só lugar.
                </p>
              </Reveal>

              <Reveal delay={120}>
                <ul className="mt-10 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
                  {features.map((f, i) => (
                    <li
                      key={f.title}
                      className="group flex items-start gap-4 py-4 transition-all hover:pl-1"
                    >
                      <span
                        className="technical-number mt-1 text-[11px] font-medium transition-transform duration-300 group-hover:scale-110"
                        style={{ color: accentColor[f.accent] }}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <p className="text-[14.5px] font-medium leading-[1.4] text-[var(--color-text-primary)]">
                          {f.title}
                        </p>
                        <p className="mt-0.5 text-[13.5px] leading-[1.5] text-[var(--color-text-secondary)]">
                          {f.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>

            {/* base: cross-sell para visitantes */}
            <Reveal delay={240}>
              <div className="flex flex-col gap-2 border-t border-[var(--color-border-default)] pt-6 md:flex-row md:items-center md:justify-between">
                <p className="text-[13.5px] text-[var(--color-text-secondary)]">
                  Ainda não conhece o Prumum?
                </p>
                <Link
                  href="/contato"
                  className="group inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--color-text-primary)]"
                >
                  <span className="relative">
                    Solicitar demonstração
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
            </Reveal>
          </div>
        </aside>

        {/* ─── Coluna do form (direita) ────────────────────────────────── */}
        <section className="flex items-center justify-center px-6 py-16 md:px-10 md:py-12">
          <Reveal delay={80}>
            <div className="w-full max-w-[420px]">
              <p className="technical-label">Entrar</p>
              <h2 className="mt-3 font-[var(--font-display)] text-[28px] font-semibold tracking-[-0.015em] text-[var(--color-text-primary)] md:text-[32px]">
                Acesse sua conta
              </h2>
              <p className="mt-2 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                Use o e-mail e a senha cadastrados pelo seu escritório.
              </p>

              <div className="mt-8">
                <LoginForm />
              </div>

              <p className="mt-6 text-center text-[13px] text-[var(--color-text-secondary)]">
                Ainda não tem uma conta?{' '}
                <Link
                  href="/cadastro"
                  className="group inline-block font-medium text-[var(--color-text-primary)]"
                >
                  <span className="relative">
                    Criar conta
                    <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
                  </span>
                </Link>
              </p>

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
                  política de privacidade
                </Link>
                .
              </p>
            </div>
          </Reveal>
        </section>
      </div>
    </main>
  );
}
