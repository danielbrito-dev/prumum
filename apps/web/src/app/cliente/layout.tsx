/**
 * Layout do portal do cliente final (read-only).
 *
 * Visual intencionalmente mais enxuto que o painel do escritório —
 * comunica que é um espaço de acompanhamento, não de operação.
 */
export default function ClienteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--color-bg-canvas)]">
      <header className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
        <div className="mx-auto flex h-[var(--layout-topbar-height)] w-full max-w-[960px] items-center justify-between px-8">
          <span className="font-[var(--font-display)] text-[18px] font-semibold tracking-tight">
            Prumum
          </span>
          <span className="text-xs uppercase tracking-[0.14em] text-[var(--color-text-tertiary)]">
            Acompanhamento de projeto
          </span>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[960px] px-8 py-12">{children}</main>
    </div>
  );
}
