/**
 * Cabeçalho de seção com numeração em mono à esquerda e copy à direita.
 * Referência: cartouche de planta de arquitetura.
 */
export function SectionHeading({
  index,
  eyebrow,
  title,
  lead,
}: {
  index: string;
  eyebrow?: string;
  title: React.ReactNode;
  lead?: React.ReactNode;
}) {
  return (
    <div className="grid gap-10 md:grid-cols-[140px_1fr] md:gap-16">
      <div className="flex md:flex-col md:items-start">
        <span className="technical-number text-[var(--color-text-tertiary)] text-[42px] font-medium leading-none md:text-[56px]">
          {index}
        </span>
      </div>
      <div className="max-w-[720px]">
        {eyebrow && <p className="technical-label mb-3">{eyebrow}</p>}
        <h2 className="font-[var(--font-display)] text-[30px] font-semibold leading-[1.15] tracking-[-0.01em] text-[var(--color-text-primary)] md:text-[38px]">
          {title}
        </h2>
        {lead && (
          <p className="mt-5 max-w-[560px] text-[16.5px] leading-[1.65] text-[var(--color-text-secondary)]">
            {lead}
          </p>
        )}
      </div>
    </div>
  );
}
