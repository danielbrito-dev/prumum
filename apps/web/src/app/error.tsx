'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';

/**
 * Error boundary do App Router. Captura exceções dentro de rotas.
 * Deve ser client component (state + reset callback).
 */
export default function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Em produção, enviar para observability (Sentry, Datadog, etc.)
    // eslint-disable-next-line no-console
    console.error('[prumum/web] route error:', error);
  }, [error]);

  return (
    <>
      <SiteHeader />
      <main className="relative overflow-hidden bg-[var(--color-bg-canvas)]">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.3]"
          style={{
            backgroundImage:
              'linear-gradient(to right, var(--color-border-default) 1px, transparent 1px), linear-gradient(to bottom, var(--color-border-default) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
            maskImage:
              'radial-gradient(ellipse at center, black 30%, transparent 80%)',
            WebkitMaskImage:
              'radial-gradient(ellipse at center, black 30%, transparent 80%)',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(ellipse 40% 50% at 50% 50%, color-mix(in oklab, var(--color-error-500) 10%, transparent), transparent 70%)',
          }}
          aria-hidden="true"
        />

        <section className="relative mx-auto flex min-h-[70vh] w-full max-w-[1320px] items-center px-8 py-24 md:py-32">
          <div className="grid w-full gap-10 md:grid-cols-[auto_1fr] md:items-center md:gap-20">
            <div
              className="fade-up relative"
              style={{ '--delay': '0ms' } as React.CSSProperties}
            >
              <span
                className="technical-number block font-medium leading-none text-[var(--color-text-primary)]"
                style={{ fontSize: 'clamp(120px, 22vw, 240px)' }}
              >
                500
              </span>
              <span
                aria-hidden="true"
                className="absolute -left-3 top-1/2 h-[88%] w-[2px] -translate-y-1/2 rounded-full bg-[var(--color-error-500)]"
              />
            </div>

            <div
              className="fade-up max-w-[480px]"
              style={{ '--delay': '180ms' } as React.CSSProperties}
            >
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[var(--color-error-500)]" />
                <p
                  className="technical-label"
                  style={{ color: 'var(--color-error-500)' }}
                >
                  Erro · Algo saiu de prumo
                </p>
              </div>
              <h1 className="mt-6 font-[var(--font-display)] text-[32px] font-semibold leading-[1.1] tracking-[-0.015em] text-[var(--color-text-primary)] md:text-[44px]">
                Tivemos um problema ao carregar esta página.
              </h1>
              <p className="mt-5 text-[16px] leading-[1.65] text-[var(--color-text-secondary)]">
                Um erro inesperado aconteceu. Já fomos notificados e estamos
                verificando. Enquanto isso, você pode tentar novamente ou voltar
                para a home.
              </p>

              {error.digest && (
                <p className="mt-5 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 py-2 font-[var(--font-mono)] text-[12px] text-[var(--color-text-tertiary)]">
                  ref: {error.digest}
                </p>
              )}

              <div className="mt-9 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={reset}
                  className="group inline-flex h-11 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-5 text-[14px] font-medium text-[var(--color-text-inverse)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-px hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_88%,black)] hover:shadow-[var(--shadow-md)]"
                >
                  <svg
                    viewBox="0 0 12 12"
                    className="h-3 w-3 transition-transform duration-300 group-hover:rotate-180"
                    aria-hidden="true"
                  >
                    <path
                      d="M10 6A4 4 0 1 1 8.8 3.2M10 2v2.5H7.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  Tentar novamente
                </button>
                <Link
                  href="/"
                  className="group inline-flex h-11 items-center rounded-[var(--radius-md)] border border-[var(--color-border-default)] px-5 text-[14px] font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-border-strong)]"
                >
                  <span className="relative">
                    Voltar para a home
                    <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
