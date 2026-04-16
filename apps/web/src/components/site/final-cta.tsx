import Link from 'next/link';

/**
 * CTA final reutilizado em todas as páginas públicas.
 * Bloco graphite blue com grid sutil e réguas terracotta emoldurando o eyebrow.
 *
 * CTAs default: "Criar conta grátis" (primário, → /cadastro)
 *               "Falar com o time"   (secundário, → /contato)
 *
 * Cada página pode customizar via props.
 */
export function FinalCta({
  eyebrow = 'Próximo passo',
  title = 'Coloque seu escritório em prumo.',
  lead = 'Crie sua conta gratuita e configure a primeira empresa em alguns minutos.',
  primaryHref = '/cadastro',
  primaryLabel = 'Criar conta grátis',
  secondaryHref = '/contato',
  secondaryLabel = 'Falar com o time',
}: {
  eyebrow?: string;
  title?: string;
  lead?: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <section className="relative mx-auto w-full max-w-[1320px] px-8 py-28 md:py-40">
      <div className="relative overflow-hidden rounded-[var(--radius-xl)] bg-[var(--color-brand-primary)] px-10 py-20 text-center md:px-16 md:py-28">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)',
            backgroundSize: '80px 80px',
          }}
          aria-hidden="true"
        />

        <div className="relative">
          <div className="mx-auto inline-flex items-center gap-3">
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
            <p
              className="technical-label"
              style={{ color: 'var(--color-brand-accent)' }}
            >
              {eyebrow}
            </p>
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          </div>

          <h2 className="mx-auto mt-6 max-w-[780px] font-[var(--font-display)] text-[36px] font-semibold leading-[1.08] tracking-[-0.02em] text-[var(--color-text-inverse)] md:text-[56px]">
            {title}
          </h2>
          <p className="mx-auto mt-5 max-w-[540px] text-[16.5px] leading-[1.6] text-[color-mix(in_oklab,white_70%,transparent)]">
            {lead}
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={primaryHref}
              className="group inline-flex h-12 items-center gap-2 rounded-[var(--radius-md)] bg-white px-6 text-[14.5px] font-medium text-[var(--color-brand-primary)] transition-all hover:scale-[1.015] hover:shadow-[var(--shadow-md)]"
            >
              {primaryLabel}
              <svg
                viewBox="0 0 12 12"
                className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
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
            </Link>
            <Link
              href={secondaryHref}
              className="group inline-flex h-12 items-center rounded-[var(--radius-md)] border border-[color-mix(in_oklab,white_25%,transparent)] px-5 text-[14.5px] font-medium text-[var(--color-text-inverse)] transition-colors hover:bg-[color-mix(in_oklab,white_10%,transparent)]"
            >
              <span className="relative">
                {secondaryLabel}
                <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
