/**
 * Cabeçalho de página interna. Variação do SectionHeading com tipografia maior,
 * sem numeral (páginas ainda não começaram a numerar seções aqui).
 */
export function PageIntro({
  eyebrow,
  title,
  lead,
}: {
  eyebrow: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.3]"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--color-border-default) 1px, transparent 1px), linear-gradient(to bottom, var(--color-border-default) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage:
            'linear-gradient(to bottom, black 20%, transparent 90%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, black 20%, transparent 90%)',
        }}
        aria-hidden="true"
      />
      <div className="relative mx-auto w-full max-w-[1320px] px-8 pb-16 pt-16 md:pb-24 md:pt-24">
        <div className="flex items-center gap-3">
          <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
          <p
            className="technical-label"
            style={{ color: 'var(--color-brand-accent)' }}
          >
            {eyebrow}
          </p>
        </div>
        <h1 className="mt-6 max-w-[900px] font-[var(--font-display)] text-[44px] font-semibold leading-[1.06] tracking-[-0.022em] text-[var(--color-text-primary)] md:text-[64px]">
          {title}
        </h1>
        {lead && (
          <p className="mt-6 max-w-[640px] text-[17px] leading-[1.6] text-[var(--color-text-secondary)]">
            {lead}
          </p>
        )}
      </div>
    </section>
  );
}
