import type { Metadata } from 'next';
import Link from 'next/link';
import { PrumumMark } from '@/components/site/prumum-mark';
import { Reveal } from '@/components/site/reveal';
import { RecoverForm } from './recover-form';

export const metadata: Metadata = {
  title: 'Recuperar acesso',
  description:
    'Recupere o acesso à sua conta Prumum por e-mail. Enviamos um link para você redefinir a senha.',
  robots: { index: false, follow: false },
};

const reassurances = [
  {
    title: 'Link enviado por e-mail',
    body: 'Em alguns segundos você recebe a instrução completa.',
    accent: 'brand',
  },
  {
    title: 'Validade de 1 hora',
    body: 'O link expira automaticamente para sua segurança.',
    accent: 'terracotta',
  },
  {
    title: 'Sem complicação',
    body: 'Define uma nova senha e volta ao trabalho.',
    accent: 'success',
  },
] as const;

const accentColor: Record<'brand' | 'terracotta' | 'success', string> = {
  brand: 'var(--color-brand-primary)',
  terracotta: 'var(--color-brand-accent)',
  success: 'var(--color-success-500)',
};

export default function RecuperarSenhaPage() {
  return (
    <main className="min-h-dvh bg-[var(--color-bg-canvas)]">
      <div className="grid min-h-dvh md:grid-cols-[1.05fr_1fr]">
        {/* ─── Editorial ─────────────────────────────────────────────── */}
        <aside className="relative overflow-hidden border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)] md:border-b-0 md:border-r">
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

            <div className="my-12 max-w-[480px] md:my-0">
              <Reveal>
                <div className="flex items-center gap-3">
                  <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
                  <p
                    className="technical-label"
                    style={{ color: 'var(--color-brand-accent)' }}
                  >
                    Recuperar acesso · Plataforma
                  </p>
                </div>
                <h1 className="mt-6 font-[var(--font-display)] text-[36px] font-semibold leading-[1.1] tracking-[-0.02em] text-[var(--color-text-primary)] md:text-[44px]">
                  Sem stress.{' '}
                  <span className="italic font-medium text-[var(--color-text-secondary)]">
                    Vamos te enviar um link.
                  </span>
                </h1>
                <p className="mt-5 max-w-[420px] text-[15.5px] leading-[1.65] text-[var(--color-text-secondary)]">
                  Informe o e-mail cadastrado no seu escritório. Em instantes você
                  recebe um link para definir uma nova senha e voltar a operar.
                </p>
              </Reveal>

              <Reveal delay={120}>
                <ul className="mt-10 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
                  {reassurances.map((r, i) => (
                    <li
                      key={r.title}
                      className="group flex items-start gap-4 py-4 transition-all hover:pl-1"
                    >
                      <span
                        className="technical-number mt-1 text-[11px] font-medium transition-transform duration-300 group-hover:scale-110"
                        style={{ color: accentColor[r.accent] }}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <div>
                        <p className="text-[14.5px] font-medium leading-[1.4] text-[var(--color-text-primary)]">
                          {r.title}
                        </p>
                        <p className="mt-0.5 text-[13.5px] leading-[1.5] text-[var(--color-text-secondary)]">
                          {r.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>

            <Reveal delay={240}>
              <div className="flex flex-col gap-2 border-t border-[var(--color-border-default)] pt-6 md:flex-row md:items-center md:justify-between">
                <p className="text-[13.5px] text-[var(--color-text-secondary)]">
                  Continua com problema?
                </p>
                <Link
                  href="/contato"
                  className="group inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--color-text-primary)]"
                >
                  <span className="relative">
                    Falar com o time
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

        {/* ─── Form ───────────────────────────────────────────────────── */}
        <section className="flex items-center justify-center px-6 py-16 md:px-10 md:py-12">
          <Reveal delay={80}>
            <div className="w-full max-w-[420px]">
              <p className="technical-label">Recuperar acesso</p>
              <h2 className="mt-3 font-[var(--font-display)] text-[28px] font-semibold tracking-[-0.015em] text-[var(--color-text-primary)] md:text-[32px]">
                Esqueceu a senha?
              </h2>
              <p className="mt-2 text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
                Sem problema. Informe seu e-mail e enviamos um link para você criar
                uma nova senha.
              </p>

              <div className="mt-8">
                <RecoverForm />
              </div>

              <p className="mt-8 text-center text-[13px] text-[var(--color-text-secondary)]">
                Lembrou da senha?{' '}
                <Link
                  href="/entrar"
                  className="group inline-block font-medium text-[var(--color-text-primary)]"
                >
                  <span className="relative">
                    Voltar para entrar
                    <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
                  </span>
                </Link>
              </p>
            </div>
          </Reveal>
        </section>
      </div>
    </main>
  );
}
