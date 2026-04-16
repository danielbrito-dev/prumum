/**
 * Composição visual do hero — abstração arquitetônica com dados.
 *
 * Layout:
 *   [ projeto   ]  [ financeiro ]
 *   [ heatmap   ]  [ próxima    ]
 *
 * Tiles posicionados em absoluta com gaps verticais e horizontais explícitos
 * para evitar sobreposição em qualquer largura de container.
 */

const heatmapData = [
  [1, 2, 3, 4, 3, 2, 1],
  [2, 3, 4, 4, 3, 2, 1],
  [3, 4, 3, 2, 3, 4, 3],
  [2, 3, 4, 3, 4, 4, 2],
  [1, 2, 3, 3, 2, 3, 1],
];

const heatColors = [
  'color-mix(in oklab, var(--color-brand-primary) 5%, var(--color-bg-canvas))',
  'color-mix(in oklab, var(--color-brand-primary) 18%, var(--color-bg-canvas))',
  'color-mix(in oklab, var(--color-brand-primary) 38%, var(--color-bg-canvas))',
  'color-mix(in oklab, var(--color-brand-primary) 62%, var(--color-bg-canvas))',
  'color-mix(in oklab, var(--color-brand-accent) 85%, var(--color-bg-canvas))',
];

export function HeroComposition() {
  return (
    <div className="relative aspect-[5/4.8] w-full">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 500 480"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <pattern id="graph-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="var(--color-border-default)"
              strokeWidth="0.5"
              opacity="0.6"
            />
          </pattern>
          <pattern id="graph-grid-major" width="100" height="100" patternUnits="userSpaceOnUse">
            <path
              d="M 100 0 L 0 0 0 100"
              fill="none"
              stroke="var(--color-border-strong)"
              strokeWidth="0.6"
              opacity="0.7"
            />
          </pattern>
        </defs>
        <rect width="500" height="480" fill="url(#graph-grid)" />
        <rect width="500" height="480" fill="url(#graph-grid-major)" />
      </svg>

      <div className="absolute inset-0 p-4 md:p-8">
        {/* Tile principal — projeto com etapas */}
        <div
          className="fade-up absolute left-[3%] top-[5%] w-[52%] rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-5 shadow-[var(--shadow-md)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lg)]"
          style={{ '--delay': '80ms' } as React.CSSProperties}
        >
          <div className="flex items-center justify-between">
            <p className="technical-label">Projeto · 042</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-success-100)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-success-700)]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-[var(--color-success-500)] opacity-60" />
                <span className="relative h-1.5 w-1.5 rounded-full bg-[var(--color-success-500)]" />
              </span>
              Em andamento
            </span>
          </div>
          <h3 className="mt-3 font-[var(--font-display)] text-[17px] font-semibold text-[var(--color-text-primary)]">
            Residência Vila Madalena
          </h3>
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
            Etapa 3 de 6 · Anteprojeto executivo
          </p>

          <div className="mt-4 space-y-2">
            {[
              { label: 'Briefing', done: true },
              { label: 'Estudo preliminar', done: true },
              { label: 'Anteprojeto', done: false, current: true },
              { label: 'Executivo', done: false },
            ].map((stage) => (
              <div key={stage.label} className="flex items-center gap-3">
                <div
                  className="flex h-4 w-4 items-center justify-center rounded-full border"
                  style={{
                    backgroundColor: stage.done
                      ? 'var(--color-brand-primary)'
                      : 'var(--color-bg-surface)',
                    borderColor:
                      stage.done || stage.current
                        ? 'var(--color-brand-primary)'
                        : 'var(--color-border-strong)',
                  }}
                >
                  {stage.done && (
                    <svg viewBox="0 0 8 8" className="h-2 w-2 text-white" fill="none">
                      <path
                        d="M1.5 4l2 2 3-4"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {stage.current && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-brand-primary)]" />
                  )}
                </div>
                <span
                  className={`text-[13px] ${
                    stage.done
                      ? 'text-[var(--color-text-tertiary)] line-through'
                      : stage.current
                        ? 'font-medium text-[var(--color-text-primary)]'
                        : 'text-[var(--color-text-secondary)]'
                  }`}
                >
                  {stage.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Tile financeiro — top-right */}
        <div
          className="fade-up absolute right-[3%] top-[3%] w-[40%] rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-sm)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-md)]"
          style={{ '--delay': '180ms' } as React.CSSProperties}
        >
          <div className="flex items-center justify-between">
            <p className="technical-label">Recebimentos · abr</p>
            <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-[var(--color-success-700)]">
              <svg viewBox="0 0 8 8" className="h-2 w-2" fill="none">
                <path
                  d="M2 5.5L4 2.5L6 5.5"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              +12%
            </span>
          </div>
          <p className="mt-2 font-[var(--font-display)] text-[22px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            R$ 84.200
          </p>
          <div className="mt-3 flex items-end gap-1.5">
            {[32, 48, 40, 66, 52, 78, 64].map((h, i) => {
              const isPeak = i === 5;
              const isSuccess = i === 3 || i === 6;
              return (
                <div
                  key={i}
                  className="flex-1 rounded-sm transition-all duration-500"
                  style={{
                    height: `${h}%`,
                    minHeight: '6px',
                    maxHeight: '44px',
                    backgroundColor: isPeak
                      ? 'var(--color-brand-accent)'
                      : isSuccess
                        ? 'color-mix(in oklab, var(--color-success-500) 50%, transparent)'
                        : 'color-mix(in oklab, var(--color-brand-primary) 22%, transparent)',
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Tile heatmap — bottom-left */}
        <div
          className="fade-up absolute bottom-[4%] left-[3%] w-[44%] rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-sm)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-md)]"
          style={{ '--delay': '320ms' } as React.CSSProperties}
        >
          <div className="flex items-center justify-between">
            <p className="technical-label">Atividade · 5 sem</p>
            <p className="technical-number text-[10px] text-[var(--color-text-tertiary)]">
              35 dias
            </p>
          </div>
          <div className="mt-3 grid grid-flow-col grid-rows-5 gap-[3px]">
            {heatmapData.flat().map((level, i) => (
              <div
                key={i}
                className="aspect-square rounded-[2px]"
                style={{ backgroundColor: heatColors[level] }}
              />
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between text-[10px] text-[var(--color-text-tertiary)]">
            <span>Menos</span>
            <div className="flex gap-0.5">
              {heatColors.map((c, i) => (
                <div
                  key={i}
                  className="h-2 w-2 rounded-[2px]"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <span>Mais</span>
          </div>
        </div>

        {/* Tile de próxima entrega — bottom-right */}
        <div
          className="fade-up absolute bottom-[5%] right-[3%] w-[46%] rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4 shadow-[var(--shadow-sm)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-md)]"
          style={{ '--delay': '420ms' } as React.CSSProperties}
        >
          <div className="flex items-center justify-between">
            <p className="technical-label">Próxima entrega</p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-warning-100)] px-2 py-0.5 text-[10px] font-medium text-[var(--color-warning-700)]">
              <span className="h-1 w-1 rounded-full bg-[var(--color-warning-500)]" />
              3 dias
            </span>
          </div>
          <p className="mt-2 text-[14px] font-medium text-[var(--color-text-primary)]">
            Apresentação ao cliente
          </p>
          <p className="text-[12.5px] text-[var(--color-text-secondary)]">
            Residência Vila Madalena
          </p>
          <div className="mt-3 flex items-center gap-2">
            <div className="flex -space-x-1.5">
              {['JM', 'CR', 'AS'].map((ini, i) => (
                <div
                  key={ini}
                  className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--color-bg-surface)] text-[9px] font-semibold text-[var(--color-text-inverse)]"
                  style={{
                    backgroundColor: [
                      'var(--color-brand-primary)',
                      'var(--color-brand-accent)',
                      'color-mix(in oklab, var(--color-brand-primary) 60%, var(--color-brand-accent))',
                    ][i],
                    zIndex: 3 - i,
                  }}
                >
                  {ini}
                </div>
              ))}
            </div>
            <span className="text-[11px] text-[var(--color-text-tertiary)]">
              3 responsáveis
            </span>
          </div>
        </div>

        {/* Régua terracotta — entre os 4 quadrantes, na faixa central */}
        <div
          className="fade-up absolute left-[50%] top-[46%] h-[48px] w-[2px] -translate-x-1/2 rounded-full"
          style={{
            backgroundColor: 'var(--color-brand-accent)',
            '--delay': '560ms',
          } as React.CSSProperties}
        />
      </div>
    </div>
  );
}
