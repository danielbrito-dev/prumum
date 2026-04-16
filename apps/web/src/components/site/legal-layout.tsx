import type { ReactNode } from 'react';

export type LegalSection = {
  id: string;
  title: string;
  body: ReactNode;
};

/**
 * Layout compartilhado de páginas legais (privacidade, termos, etc.).
 * Sidebar sticky com índice clicável + corpo em coluna de leitura.
 */
export function LegalLayout({
  version,
  lastUpdated,
  sections,
  notice,
}: {
  version: string;
  lastUpdated: string;
  sections: LegalSection[];
  notice?: ReactNode;
}) {
  return (
    <section className="border-t border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
      <div className="mx-auto w-full max-w-[1320px] px-8 pb-32 pt-12 md:pt-16">
        <div className="grid gap-12 md:grid-cols-[280px_1fr] md:gap-20">
          <aside className="md:sticky md:top-[88px] md:self-start">
            <p className="technical-label">Versão</p>
            <p className="technical-number mt-2 text-[14px] text-[var(--color-text-primary)]">
              {version}
            </p>
            <p className="technical-label mt-6">Atualizado em</p>
            <p className="mt-2 text-[14px] text-[var(--color-text-primary)]">
              {lastUpdated}
            </p>
            <p className="technical-label mt-6">Contato</p>
            <a
              href="mailto:contato@prumum.com"
              className="group mt-2 inline-block text-[14px] text-[var(--color-text-primary)] transition-colors hover:text-[var(--color-brand-accent)]"
            >
              <span className="relative">
                contato@prumum.com
                <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
              </span>
            </a>

            <div className="mt-10 hidden border-t border-[var(--color-border-default)] pt-6 md:block">
              <p className="technical-label mb-4">Índice</p>
              <ol className="flex flex-col gap-2">
                {sections.map((s, i) => (
                  <li key={s.id}>
                    <a
                      href={`#${s.id}`}
                      className="group flex items-start gap-3 text-[13px] text-[var(--color-text-secondary)] transition-colors hover:text-[var(--color-text-primary)]"
                    >
                      <span className="technical-number shrink-0 text-[var(--color-text-tertiary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="leading-[1.4]">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </aside>

          <article className="max-w-[700px] text-[15.5px] leading-[1.75] text-[var(--color-text-secondary)]">
            {notice && (
              <div className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-warning-500)]/30 bg-[var(--color-warning-100)] p-5 text-[14px] text-[var(--color-warning-700)]">
                <svg
                  viewBox="0 0 16 16"
                  className="mt-0.5 h-4 w-4 shrink-0"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.2" />
                  <path
                    d="M8 4.5v4M8 11v.01"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </svg>
                <div>{notice}</div>
              </div>
            )}

            <div className="flex flex-col">
              {sections.map((s, i) => (
                <section
                  key={s.id}
                  id={s.id}
                  className="scroll-mt-24 border-b border-[var(--color-border-default)] py-10 first:pt-10 last:border-b-0"
                >
                  <div className="flex items-center gap-3">
                    <span className="technical-number text-[12px] font-medium text-[var(--color-brand-accent)]">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="h-px w-6 bg-[var(--color-brand-accent)]" />
                  </div>
                  <h2 className="mt-3 font-[var(--font-display)] text-[22px] font-semibold tracking-tight text-[var(--color-text-primary)] md:text-[26px]">
                    {s.title}
                  </h2>
                  <div className="mt-5 flex flex-col gap-4 text-[15px] leading-[1.75] text-[var(--color-text-secondary)]">
                    {s.body}
                  </div>
                </section>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
