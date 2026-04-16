import Link from 'next/link';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { SectionHeading } from '@/components/site/section-heading';
import { HeroComposition } from '@/components/site/hero-composition';
import { FinalCta } from '@/components/site/final-cta';
import { Reveal } from '@/components/site/reveal';
import { StatCounter } from '@/components/site/stat-counter';

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="bg-[var(--color-bg-canvas)]">
        <Hero />
        <Metrics />
        <Problem />
        <Solution />
        <Benefits />
        <Features />
        <Specialized />
        <Credibility />
        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Hero                                                                        */
/* ─────────────────────────────────────────────────────────────────────────── */

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-[var(--color-border-default)]">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.4]"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--color-border-default) 1px, transparent 1px), linear-gradient(to bottom, var(--color-border-default) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse at top, black 35%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse at top, black 35%, transparent 80%)',
        }}
        aria-hidden="true"
      />

      {/* Glow terracotta sutil no topo */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[520px] opacity-40"
        style={{
          background:
            'radial-gradient(ellipse 60% 80% at 50% 0%, color-mix(in oklab, var(--color-brand-accent) 10%, transparent), transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto grid w-full max-w-[1320px] gap-14 px-8 pb-24 pt-20 md:grid-cols-[1.05fr_1fr] md:items-center md:gap-16 md:pb-32 md:pt-28">
        <div>
          <div
            className="fade-up flex items-center gap-3"
            style={{ '--delay': '0ms' } as React.CSSProperties}
          >
            <span className="h-px w-8 bg-[var(--color-brand-accent)]" />
            <p className="technical-label" style={{ color: 'var(--color-brand-accent)' }}>
              Gestão · escritórios de arquitetura
            </p>
          </div>

          <h1
            className="fade-up mt-6 max-w-[640px] font-[var(--font-display)] text-[44px] font-semibold leading-[1.04] tracking-[-0.025em] text-[var(--color-text-primary)] md:text-[64px]"
            style={{ '--delay': '80ms' } as React.CSSProperties}
          >
            Gestão para escritórios de arquitetura,{' '}
            <span className="italic font-medium text-[var(--color-text-secondary)]">
              em prumo.
            </span>
          </h1>

          <p
            className="fade-up mt-6 max-w-[540px] text-[17px] leading-[1.6] text-[var(--color-text-secondary)]"
            style={{ '--delay': '180ms' } as React.CSSProperties}
          >
            O Prumum organiza clientes, propostas, projetos, contratos e financeiro
            em um só lugar — para dar mais clareza, controle e previsibilidade à
            operação do escritório.
          </p>

          <div
            className="fade-up mt-10 flex flex-wrap items-center gap-3"
            style={{ '--delay': '260ms' } as React.CSSProperties}
          >
            <Link
              href="/cadastro"
              className="group inline-flex h-12 items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-brand-primary)] px-6 text-[14.5px] font-medium text-[var(--color-text-inverse)] shadow-[var(--shadow-sm)] transition-all duration-200 hover:-translate-y-px hover:bg-[color-mix(in_oklab,var(--color-brand-primary)_88%,black)] hover:shadow-[var(--shadow-md)]"
            >
              Criar conta grátis
              <svg viewBox="0 0 12 12" className="h-3 w-3 transition-transform duration-200 group-hover:translate-x-0.5">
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
              href="/contato"
              className="group inline-flex h-12 items-center rounded-[var(--radius-md)] border border-transparent px-5 text-[14.5px] font-medium text-[var(--color-text-primary)] transition-colors hover:border-[var(--color-border-default)]"
            >
              <span className="relative">
                Falar com o time
                <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-[var(--color-brand-accent)] transition-transform duration-300 group-hover:scale-x-100" />
              </span>
            </Link>
          </div>

          <div
            className="fade-up mt-10 flex flex-wrap items-center gap-x-6 gap-y-2"
            style={{ '--delay': '360ms' } as React.CSSProperties}
          >
            <div className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
              <svg viewBox="0 0 12 12" className="h-3 w-3 text-[var(--color-success-500)]" aria-hidden="true">
                <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" strokeWidth="1" />
                <path
                  d="M3.5 6l2 2 3-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Feito para escritórios de arquitetura
            </div>
            <div className="flex items-center gap-2 text-[13px] text-[var(--color-text-tertiary)]">
              <svg viewBox="0 0 12 12" className="h-3 w-3 text-[var(--color-success-500)]" aria-hidden="true">
                <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" strokeWidth="1" />
                <path
                  d="M3.5 6l2 2 3-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Construído com uso real
            </div>
          </div>
        </div>

        <div
          className="fade-up relative"
          style={{ '--delay': '120ms' } as React.CSSProperties}
        >
          <HeroComposition />
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Metrics — signature moment com counters animados                            */
/* ─────────────────────────────────────────────────────────────────────────── */

function Metrics() {
  const metrics = [
    { value: 6, suffix: '', label: 'Áreas integradas', sub: 'Clientes a indicadores' },
    { value: 1, suffix: '', label: 'Operação centralizada', sub: 'Sem controles paralelos' },
    { value: 100, suffix: '%', label: 'Foco em arquitetura', sub: 'Não é ERP genérico adaptado' },
  ];

  return (
    <section className="relative overflow-hidden border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
      <div className="mx-auto w-full max-w-[1320px] px-8 py-16 md:py-20">
        <div className="grid gap-10 md:grid-cols-3 md:gap-4">
          {metrics.map((m, i) => (
            <Reveal key={m.label} delay={i * 120}>
              <div className="group flex items-baseline gap-4 border-l-2 border-[var(--color-border-default)] pl-6 transition-colors hover:border-[var(--color-brand-accent)]">
                <div className="font-[var(--font-display)] text-[56px] font-semibold leading-none tracking-[-0.03em] text-[var(--color-text-primary)] md:text-[72px]">
                  <StatCounter value={m.value} suffix={m.suffix} />
                </div>
                <div>
                  <p className="font-[var(--font-display)] text-[15px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                    {m.label}
                  </p>
                  <p className="text-[13px] text-[var(--color-text-secondary)]">
                    {m.sub}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Problem                                                                     */
/* ─────────────────────────────────────────────────────────────────────────── */

const pains = [
  {
    title: 'Propostas sem acompanhamento claro',
    body: 'O comercial perde visibilidade e o escritório deixa de saber exatamente o que está em andamento.',
    tone: 'warning',
  },
  {
    title: 'Projetos sem visão centralizada',
    body: 'Status, etapas e prioridades ficam dispersos em diferentes lugares.',
    tone: 'warning',
  },
  {
    title: 'Contratos e arquivos espalhados',
    body: 'Documentos importantes acabam descentralizados e difíceis de acompanhar.',
    tone: 'error',
  },
  {
    title: 'Financeiro sem clareza',
    body: 'Recebimentos, pendências e fluxo do escritório ficam menos previsíveis.',
    tone: 'error',
  },
  {
    title: 'Retrabalho operacional',
    body: 'A equipe gasta tempo buscando informação, confirmando status e refazendo controles.',
    tone: 'warning',
  },
  {
    title: 'Gestão dependente da memória',
    body: 'Boa parte da operação depende de quem lembra, e não de um sistema confiável.',
    tone: 'error',
  },
] as const;

const toneColor: Record<'warning' | 'error', string> = {
  warning: 'var(--color-warning-500)',
  error: 'var(--color-error-500)',
};

function Problem() {
  return (
    <section className="border-b border-[var(--color-border-default)]">
      <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
        <Reveal>
          <SectionHeading
            index="01"
            eyebrow="O problema"
            title="A gestão do escritório não deveria depender de planilhas soltas e controles improvisados."
            lead="Muitos escritórios de arquitetura ainda operam com informações espalhadas entre Excel, Google Drive, mensagens e anotações paralelas. Isso dificulta o acompanhamento da operação, aumenta retrabalho e reduz previsibilidade."
          />
        </Reveal>

        <div className="mt-16 grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-border-default)] md:grid-cols-2 lg:grid-cols-3">
          {pains.map((pain, i) => (
            <Reveal key={pain.title} delay={i * 60}>
              <div className="group relative h-full cursor-default bg-[var(--color-bg-surface)] p-7 transition-colors hover:bg-[var(--color-bg-surface-subtle)]">
                <span
                  className="absolute left-0 top-0 h-full w-0.5 origin-top scale-y-0 transition-transform duration-300 group-hover:scale-y-100"
                  style={{ backgroundColor: toneColor[pain.tone] }}
                  aria-hidden="true"
                />
                <div className="flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: toneColor[pain.tone] }}
                  />
                  <p className="technical-number text-[11px] font-medium text-[var(--color-text-tertiary)]">
                    {String(i + 1).padStart(2, '0')}
                  </p>
                </div>
                <h3 className="mt-3 text-[15.5px] font-semibold text-[var(--color-text-primary)]">
                  {pain.title}
                </h3>
                <p className="mt-2 text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">
                  {pain.body}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Solution                                                                    */
/* ─────────────────────────────────────────────────────────────────────────── */

const pillars = [
  { name: 'Clientes', desc: 'Centralize informações, histórico e contexto de cada relacionamento.' },
  { name: 'Propostas', desc: 'Acompanhe negociações e oportunidades com mais clareza.' },
  { name: 'Projetos', desc: 'Visualize etapas, andamento e prioridades de forma organizada.' },
  { name: 'Contratos', desc: 'Consolide documentos e vínculos importantes da operação.' },
  { name: 'Financeiro', desc: 'Mais visibilidade sobre recebimentos, pendências e fluxo.' },
  { name: 'Indicadores', desc: 'Transforme rotina operacional em leitura gerencial.' },
];

function Solution() {
  return (
    <section className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
      <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
        <Reveal>
          <SectionHeading
            index="02"
            eyebrow="A solução"
            title="Uma plataforma para organizar a operação do escritório em um só lugar."
            lead="O Prumum centraliza as principais frentes da rotina do escritório de arquitetura em uma estrutura mais clara, organizada e confiável. Da entrada de clientes ao acompanhamento financeiro, em uma plataforma pensada para o seu contexto."
          />
        </Reveal>

        <div className="mt-16 grid gap-10 md:grid-cols-[140px_1fr] md:gap-16">
          <div className="hidden md:block" aria-hidden="true" />
          <div className="grid gap-0 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
            {pillars.map((pillar, i) => (
              <Reveal key={pillar.name} delay={i * 60}>
                <div className="group grid grid-cols-[auto_1fr] items-baseline gap-6 py-5 md:grid-cols-[60px_200px_1fr] md:gap-8">
                  <span className="technical-number text-[13px] font-medium text-[var(--color-text-tertiary)] transition-colors group-hover:text-[var(--color-brand-accent)]">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-[var(--font-display)] text-[22px] font-semibold tracking-tight text-[var(--color-text-primary)] transition-transform duration-300 group-hover:translate-x-1 md:text-[26px]">
                    {pillar.name}
                  </h3>
                  <p className="col-span-2 text-[15px] leading-[1.6] text-[var(--color-text-secondary)] md:col-span-1">
                    {pillar.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Benefits                                                                    */
/* ─────────────────────────────────────────────────────────────────────────── */

const accentColor: Record<'brand' | 'terracotta' | 'success', string> = {
  brand: 'var(--color-brand-primary)',
  terracotta: 'var(--color-brand-accent)',
  success: 'var(--color-success-500)',
};

const benefits = [
  {
    title: 'Mais controle da operação',
    body: 'Veja com mais clareza o que está acontecendo no escritório, em vez de depender de múltiplos controles paralelos.',
    accent: 'brand',
  },
  {
    title: 'Menos improviso',
    body: 'Reduza a dependência de planilhas dispersas, anotações soltas e memória da equipe.',
    accent: 'terracotta',
  },
  {
    title: 'Mais previsibilidade',
    body: 'Acompanhe clientes, projetos, contratos e financeiro de forma mais estruturada.',
    accent: 'success',
  },
  {
    title: 'Gestão mais profissional',
    body: 'Organize a rotina do escritório com processos mais claros e consistentes.',
    accent: 'brand',
  },
  {
    title: 'Mais visibilidade sobre projetos',
    body: 'Entenda melhor prioridades, status e andamento dos trabalhos em curso.',
    accent: 'terracotta',
  },
  {
    title: 'Base para crescer com estrutura',
    body: 'Ganhe organização para evoluir o escritório sem aumentar o caos operacional.',
    accent: 'success',
  },
] as const;

function Benefits() {
  return (
    <section className="border-b border-[var(--color-border-default)]">
      <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
        <Reveal>
          <SectionHeading
            index="03"
            eyebrow="Benefícios"
            title="Mais organização para operar. Mais clareza para decidir."
            lead="O Prumum não serve apenas para registrar informações. Ele ajuda o escritório a trabalhar com mais controle, menos improviso e mais maturidade de gestão."
          />
        </Reveal>

        <div className="mt-16 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {benefits.map((b, i) => (
            <Reveal key={b.title} delay={i * 60}>
              <article className="group relative h-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-7 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)]">
                <span
                  className="absolute left-0 top-0 h-full w-[3px] origin-top scale-y-0 transition-transform duration-500 group-hover:scale-y-100"
                  style={{ backgroundColor: accentColor[b.accent] }}
                  aria-hidden="true"
                />
                <div
                  className="mb-4 inline-flex h-8 w-8 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: `color-mix(in oklab, ${accentColor[b.accent]} 12%, transparent)`,
                    color: accentColor[b.accent],
                  }}
                >
                  <span className="technical-number text-[11px] font-medium">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-[var(--font-display)] text-[19px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                  {b.title}
                </h3>
                <p className="mt-2.5 text-[14.5px] leading-[1.6] text-[var(--color-text-secondary)]">
                  {b.body}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Features                                                                    */
/* ─────────────────────────────────────────────────────────────────────────── */

const features = [
  {
    tone: 'brand',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <circle cx="12" cy="9" r="3" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M5 19c0-3.3 3.1-6 7-6s7 2.7 7 6"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    ),
    title: 'Gestão de clientes',
    body: 'Cadastre, organize e acompanhe informações importantes de cada cliente em um único lugar.',
  },
  {
    tone: 'terracotta',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M5 4h10l4 4v12a0 0 0 0 1 0 0H5a0 0 0 0 1 0 0V4z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path d="M15 4v4h4M8 12h8M8 15h8M8 18h5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
    title: 'Propostas e negociações',
    body: 'Tenha visibilidade sobre oportunidades em andamento e acompanhe propostas com mais clareza.',
  },
  {
    tone: 'brand',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <rect x="4" y="5" width="16" height="14" rx="1" stroke="currentColor" strokeWidth="1.4" />
        <path d="M4 9h16M9 5v14" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
    title: 'Gestão de projetos',
    body: 'Estruture projetos, etapas, responsáveis e status de forma mais acessível e organizada.',
  },
  {
    tone: 'terracotta',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M6 3h9l3 3v15H6z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M9 12h6M9 16h6M9 8h3"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    ),
    title: 'Contratos e documentos',
    body: 'Mantenha documentos importantes vinculados ao contexto certo, sem depender de organização paralela.',
  },
  {
    tone: 'success',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path d="M4 18L10 12L14 16L20 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M15 8h5v5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    title: 'Financeiro',
    body: 'Acompanhe recebimentos, pendências e visões consolidadas da operação financeira.',
  },
  {
    tone: 'brand',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <rect x="4" y="12" width="3" height="8" stroke="currentColor" strokeWidth="1.4" />
        <rect x="10.5" y="7" width="3" height="13" stroke="currentColor" strokeWidth="1.4" />
        <rect x="17" y="3" width="3" height="17" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    ),
    title: 'Indicadores do escritório',
    body: 'Leitura mais clara da operação para apoiar decisões com mais confiança.',
  },
] as const;

function Features() {
  return (
    <section className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
      <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
        <Reveal>
          <SectionHeading
            index="04"
            eyebrow="Funcionalidades"
            title="Tudo o que o escritório precisa para operar com mais organização."
            lead="O Prumum foi pensado para reunir em uma só plataforma as áreas mais importantes da gestão do escritório de arquitetura."
          />
        </Reveal>

        <div className="mt-16 grid gap-10 md:grid-cols-[140px_1fr] md:gap-16">
          <div className="hidden md:block" aria-hidden="true" />
          <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
            {features.map((f, i) => (
              <Reveal key={f.title} delay={i * 80}>
                <article className="group flex flex-col gap-3">
                  <div
                    className="inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border transition-all duration-300 group-hover:scale-105"
                    style={{
                      backgroundColor: `color-mix(in oklab, ${accentColor[f.tone]} 8%, var(--color-bg-surface))`,
                      borderColor: `color-mix(in oklab, ${accentColor[f.tone]} 28%, var(--color-border-default))`,
                      color: accentColor[f.tone],
                    }}
                  >
                    {f.icon}
                  </div>
                  <h3 className="mt-1 font-[var(--font-display)] text-[18px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                    {f.title}
                  </h3>
                  <p className="max-w-[440px] text-[14.5px] leading-[1.6] text-[var(--color-text-secondary)]">
                    {f.body}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Specialized                                                                 */
/* ─────────────────────────────────────────────────────────────────────────── */

function Specialized() {
  return (
    <section className="relative overflow-hidden border-b border-[var(--color-border-default)]">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.25]"
        style={{
          background:
            'radial-gradient(ellipse 40% 60% at 15% 50%, color-mix(in oklab, var(--color-brand-accent) 22%, transparent), transparent 70%)',
        }}
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
        <div className="grid gap-14 md:grid-cols-[140px_1fr_1fr] md:gap-16">
          <Reveal>
            <span className="technical-number text-[42px] font-medium leading-none text-[var(--color-text-tertiary)] md:text-[56px]">
              05
            </span>
          </Reveal>

          <Reveal delay={100}>
            <p className="technical-label mb-3">Especialização</p>
            <h2 className="font-[var(--font-display)] text-[30px] font-semibold leading-[1.15] tracking-[-0.01em] text-[var(--color-text-primary)] md:text-[38px]">
              Feito para a rotina do escritório de arquitetura. Não para adaptar um sistema genérico.
            </h2>
            <p className="mt-5 max-w-[520px] text-[16.5px] leading-[1.65] text-[var(--color-text-secondary)]">
              O Prumum nasce com foco em escritórios de arquitetura. A proposta não é
              encaixar o escritório em uma ferramenta genérica, mas construir uma
              experiência mais aderente à forma como essa operação realmente funciona.
            </p>
          </Reveal>

          <Reveal delay={200}>
            <div className="md:pt-12">
              <ul className="divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
                {[
                  'Linguagem mais próxima da realidade do arquiteto',
                  'Fluxos pensados para a rotina do escritório',
                  'Gestão com mais aderência e menos adaptação forçada',
                  'Experiência mais clara, elegante e especializada',
                ].map((point, i) => (
                  <li key={point} className="group flex items-start gap-4 py-4">
                    <span className="technical-number mt-1.5 text-[11px] font-medium text-[var(--color-brand-accent)]">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <p className="text-[15.5px] leading-[1.55] text-[var(--color-text-primary)] transition-transform duration-300 group-hover:translate-x-1">
                      {point}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────────────────────────────────── */
/* Credibility                                                                 */
/* ─────────────────────────────────────────────────────────────────────────── */

function Credibility() {
  const items = [
    { kpi: 'Uso real', label: 'Como base de evolução', accent: 'brand' },
    { kpi: 'Feedback contínuo', label: 'Na construção do produto', accent: 'terracotta' },
    { kpi: 'Foco concreto', label: 'Em problemas reais da operação', accent: 'success' },
    { kpi: 'Especialização', label: 'Em arquitetura desde o início', accent: 'brand' },
  ] as const;

  return (
    <section className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
      <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
        <Reveal>
          <SectionHeading
            index="06"
            eyebrow="Credibilidade"
            title="Construído com base na operação real de escritório de arquitetura."
            lead="O Prumum está sendo desenvolvido a partir do uso prático em escritório piloto, evoluindo com feedback contínuo para resolver problemas reais da gestão do dia a dia."
          />
        </Reveal>

        <div className="mt-16 grid gap-10 md:grid-cols-[140px_1fr] md:gap-16">
          <div className="hidden md:block" aria-hidden="true" />
          <div className="grid gap-6 md:grid-cols-2">
            {items.map((item, i) => (
              <Reveal key={item.kpi} delay={i * 80}>
                <div
                  className="group relative overflow-hidden rounded-[var(--radius-md)] border-l-2 py-3 pl-6 transition-all duration-300 hover:bg-[var(--color-bg-canvas)] hover:pl-7"
                  style={{ borderColor: accentColor[item.accent] }}
                >
                  <p className="font-[var(--font-display)] text-[22px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                    {item.kpi}
                  </p>
                  <p className="mt-1 text-[14px] text-[var(--color-text-secondary)]">
                    {item.label}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
