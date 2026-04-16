import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { PageIntro } from '@/components/site/page-intro';
import { FinalCta } from '@/components/site/final-cta';
import { SectionHeading } from '@/components/site/section-heading';
import { Reveal } from '@/components/site/reveal';

export const metadata: Metadata = {
  title: 'Para Quem É · Prumum para Arquitetos e Escritórios',
  description:
    'Veja para quais perfis de escritórios de arquitetura o Prumum foi pensado e como ele ajuda na gestão da operação.',
};

const accentColor: Record<'brand' | 'terracotta' | 'success' | 'warning', string> = {
  brand: 'var(--color-brand-primary)',
  terracotta: 'var(--color-brand-accent)',
  success: 'var(--color-success-500)',
  warning: 'var(--color-warning-500)',
};

const profiles = [
  {
    index: '01',
    tagline: 'Em fase de profissionalização',
    title: 'Arquitetos autônomos',
    description:
      'Profissionais que estão saindo da operação improvisada e começando a tratar o escritório como negócio.',
    accent: 'brand',
    pains: [
      'Controles ainda em planilhas e anotações pessoais',
      'Dificuldade para separar operação, financeiro e atendimento',
      'Pouca visibilidade sobre o próprio pipeline comercial',
    ],
  },
  {
    index: '02',
    tagline: 'Saindo do improviso',
    title: 'Escritórios pequenos em estruturação',
    description:
      'Equipes enxutas começando a padronizar processos e a criar uma rotina administrativa mais sólida.',
    accent: 'terracotta',
    pains: [
      'Processos que variam de projeto pra projeto',
      'Documentos e arquivos espalhados em múltiplos lugares',
      'Financeiro pouco previsível mês a mês',
    ],
  },
  {
    index: '03',
    tagline: 'Escalando com estrutura',
    title: 'Escritórios em crescimento',
    description:
      'Estúdios aumentando o número de clientes, projetos e equipe — e precisando crescer sem aumentar o caos.',
    accent: 'success',
    pains: [
      'Operação que cresceu mais rápido que os processos',
      'Excesso de retrabalho e informação duplicada',
      'Falta de leitura gerencial para decidir com confiança',
    ],
  },
  {
    index: '04',
    tagline: 'Operação simultânea',
    title: 'Estúdios com múltiplos projetos',
    description:
      'Escritórios tocando diversos projetos em paralelo, com necessidade de visão consolidada da carteira.',
    accent: 'warning',
    pains: [
      'Dificuldade para acompanhar status de projetos em paralelo',
      'Prioridades que se perdem entre demandas urgentes',
      'Visão fragmentada da saúde do escritório',
    ],
  },
] as const;

const secondaryProfiles = [
  {
    title: 'Escritórios de interiores',
    body: 'Rotina próxima ao escritório de arquitetura, com dinâmicas comerciais e de projeto parecidas.',
    accent: 'brand',
  },
  {
    title: 'Arquitetura e execução',
    body: 'Equipes que cuidam de projeto e obra e precisam amarrar as duas frentes em uma gestão única.',
    accent: 'terracotta',
  },
  {
    title: 'Operação administrativa enxuta',
    body: 'Escritórios com pouca estrutura administrativa querendo organizar a rotina sem virar ERP.',
    accent: 'success',
  },
] as const;

export default function ParaQuemEPage() {
  return (
    <>
      <SiteHeader />
      <main className="bg-[var(--color-bg-canvas)]">
        <PageIntro
          eyebrow="Para quem é"
          title={
            <>
              O Prumum foi pensado para escritórios que{' '}
              <span className="italic font-medium text-[var(--color-text-secondary)]">
                querem operar melhor
              </span>
              .
            </>
          }
          lead="Se o seu escritório sente que poderia estar mais organizado, com mais clareza sobre o andamento e com menos dependência de controles paralelos, o Prumum foi feito pra você."
        />

        {/* Perfis principais */}
        <section className="border-y border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
          <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
            <Reveal>
              <SectionHeading
                index="01"
                eyebrow="Perfis atendidos"
                title="Quatro perfis que encontram no Prumum um encaixe claro."
                lead="Cada perfil tem um contexto operacional próprio. Abaixo, a forma como o Prumum entra em cada um deles."
              />
            </Reveal>

            <div className="mt-16 grid gap-5 md:grid-cols-2">
              {profiles.map((p, i) => (
                <Reveal key={p.index} delay={i * 100}>
                  <article className="group relative h-full overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-8 transition-all duration-300 hover:-translate-y-1 hover:border-[var(--color-border-strong)] hover:shadow-[var(--shadow-md)] md:p-10">
                    <span
                      className="absolute left-0 top-0 h-full w-[3px] origin-top scale-y-0 transition-transform duration-500 group-hover:scale-y-100"
                      style={{ backgroundColor: accentColor[p.accent] }}
                      aria-hidden="true"
                    />

                    <div className="flex items-center gap-3">
                      <span
                        className="technical-number text-[13px] font-medium"
                        style={{ color: accentColor[p.accent] }}
                      >
                        {p.index}
                      </span>
                      <span
                        className="h-px w-6 transition-all duration-500 group-hover:w-10"
                        style={{ backgroundColor: accentColor[p.accent] }}
                      />
                      <p className="technical-label">{p.tagline}</p>
                    </div>

                    <h3 className="mt-4 font-[var(--font-display)] text-[26px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                      {p.title}
                    </h3>
                    <p className="mt-3 max-w-[420px] text-[15px] leading-[1.6] text-[var(--color-text-secondary)]">
                      {p.description}
                    </p>

                    <div className="mt-6">
                      <p className="technical-label">O que o Prumum resolve</p>
                      <ul className="mt-3 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
                        {p.pains.map((pain) => (
                          <li
                            key={pain}
                            className="group/item flex items-start gap-3 py-3 text-[14px] leading-[1.55] text-[var(--color-text-primary)] transition-all hover:pl-1"
                          >
                            <span
                              className="mt-2 h-1 w-1 shrink-0 rounded-full transition-transform duration-300 group-hover/item:scale-150"
                              style={{ backgroundColor: accentColor[p.accent] }}
                              aria-hidden="true"
                            />
                            <span>{pain}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* Perfis adjacentes */}
        <section className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-canvas)]">
          <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
            <Reveal>
              <SectionHeading
                index="02"
                eyebrow="Perfis adjacentes"
                title="Além de escritórios de arquitetura."
                lead="O produto também faz sentido para operações com dinâmica parecida à do escritório de arquitetura."
              />
            </Reveal>

            <div className="mt-16 grid gap-10 md:grid-cols-[140px_1fr] md:gap-16">
              <div className="hidden md:block" aria-hidden="true" />
              <div className="grid gap-6 md:grid-cols-3">
                {secondaryProfiles.map((p, i) => (
                  <Reveal key={p.title} delay={i * 100}>
                    <div
                      className="group h-full border-l-2 py-3 pl-6 transition-all duration-300 hover:pl-7"
                      style={{ borderColor: accentColor[p.accent] }}
                    >
                      <h3 className="font-[var(--font-display)] text-[18px] font-semibold tracking-tight text-[var(--color-text-primary)] transition-transform duration-300 group-hover:translate-x-0.5">
                        {p.title}
                      </h3>
                      <p className="mt-2 text-[14.5px] leading-[1.55] text-[var(--color-text-secondary)]">
                        {p.body}
                      </p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>

        <FinalCta
          eyebrow="Encaixe"
          title="Quer entender se o Prumum se encaixa no seu escritório?"
          lead="Crie uma conta grátis e teste no contexto da sua operação — ou fale com o time pra uma conversa rápida antes."
          primaryHref="/cadastro"
          primaryLabel="Criar conta grátis"
          secondaryHref="/contato"
          secondaryLabel="Falar com o time"
        />
      </main>
      <SiteFooter />
    </>
  );
}
