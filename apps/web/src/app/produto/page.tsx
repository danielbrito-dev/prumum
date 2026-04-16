import type { Metadata } from 'next';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { PageIntro } from '@/components/site/page-intro';
import { FinalCta } from '@/components/site/final-cta';
import { SectionHeading } from '@/components/site/section-heading';
import { Reveal } from '@/components/site/reveal';

export const metadata: Metadata = {
  title: 'Produto · Gestão para Escritórios de Arquitetura',
  description:
    'Conheça o Prumum, software de gestão para escritórios de arquitetura com foco em organização, controle e clareza operacional.',
};

const accentColor: Record<'brand' | 'terracotta' | 'success', string> = {
  brand: 'var(--color-brand-primary)',
  terracotta: 'var(--color-brand-accent)',
  success: 'var(--color-success-500)',
};

const flowSteps = [
  { step: 'Cliente', desc: 'Entrada e cadastro do relacionamento comercial.', tone: 'brand' },
  { step: 'Proposta', desc: 'Construção e acompanhamento da oportunidade.', tone: 'terracotta' },
  { step: 'Contrato', desc: 'Formalização e vínculo com o projeto.', tone: 'brand' },
  { step: 'Projeto', desc: 'Etapas, responsáveis e andamento.', tone: 'success' },
  { step: 'Entregas', desc: 'Acompanhamento operacional e marcos.', tone: 'terracotta' },
  { step: 'Financeiro', desc: 'Recebimentos, pendências e fluxo.', tone: 'brand' },
] as const;

const modules = [
  {
    index: '01',
    eyebrow: 'Módulo',
    accent: 'brand',
    title: 'Comercial e propostas',
    lead: 'Tenha visibilidade sobre oportunidades em andamento e acompanhe propostas com mais clareza.',
    items: [
      'Funil de oportunidades organizado por estágio',
      'Histórico de negociação vinculado ao cliente',
      'Propostas com estrutura padronizada',
      'Acompanhamento de conversão ao longo do tempo',
    ],
  },
  {
    index: '02',
    eyebrow: 'Módulo',
    accent: 'terracotta',
    title: 'Clientes e contratos',
    lead: 'Centralize informações, histórico e documentos vinculados a cada cliente do escritório.',
    items: [
      'Cadastro completo do cliente e do escopo contratado',
      'Contratos ligados ao contexto do projeto',
      'Documentos consolidados em um só lugar',
      'Linha do tempo do relacionamento',
    ],
  },
  {
    index: '03',
    eyebrow: 'Módulo',
    accent: 'success',
    title: 'Gestão de projetos',
    lead: 'Estruture projetos em etapas claras, com responsáveis, prazos e status fáceis de ler.',
    items: [
      'Etapas configuráveis por tipo de projeto',
      'Status e andamento com leitura imediata',
      'Responsáveis e prazos por etapa',
      'Visão de carteira com projetos em paralelo',
    ],
  },
  {
    index: '04',
    eyebrow: 'Módulo',
    accent: 'brand',
    title: 'Financeiro',
    lead: 'Acompanhe recebimentos, pendências e uma visão consolidada da operação financeira.',
    items: [
      'Recebimentos previstos e realizados',
      'Inadimplência com alerta visual',
      'Entradas e saídas por projeto',
      'Leitura mensal e anual do escritório',
    ],
  },
  {
    index: '05',
    eyebrow: 'Módulo',
    accent: 'terracotta',
    title: 'Indicadores',
    lead: 'Transforme a rotina operacional em leitura gerencial para decidir com mais confiança.',
    items: [
      'Taxa de conversão comercial',
      'Carteira ativa e tempo médio por projeto',
      'Saúde financeira em um painel único',
      'Comparativos mês a mês',
    ],
  },
  {
    index: '06',
    eyebrow: 'Módulo',
    accent: 'success',
    title: 'Visão do cliente',
    lead: 'Gere um link de acesso para que seu cliente acompanhe o andamento do projeto em modo leitura.',
    items: [
      'Acesso controlado por projeto',
      'Apenas etapas e arquivos compartilhados ficam visíveis',
      'Link revogável e com expiração',
      'Experiência separada do espaço de operação',
    ],
  },
] as const;

export default function ProdutoPage() {
  return (
    <>
      <SiteHeader />
      <main className="bg-[var(--color-bg-canvas)]">
        <PageIntro
          eyebrow="Produto"
          title={
            <>
              Uma plataforma especializada para organizar a{' '}
              <span className="italic font-medium text-[var(--color-text-secondary)]">
                operação do escritório
              </span>
              .
            </>
          }
          lead="O Prumum reúne as frentes mais importantes da rotina do escritório de arquitetura em uma estrutura única — do primeiro contato comercial ao acompanhamento financeiro."
        />

        {/* Fluxo macro */}
        <section className="relative overflow-hidden border-y border-[var(--color-border-default)] bg-[var(--color-bg-surface)]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.25]"
            style={{
              background:
                'radial-gradient(ellipse 50% 60% at 50% 50%, color-mix(in oklab, var(--color-brand-accent) 12%, transparent), transparent 70%)',
            }}
            aria-hidden="true"
          />
          <div className="relative mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
            <Reveal>
              <SectionHeading
                index="01"
                eyebrow="Fluxo macro"
                title="Como o Prumum organiza o escritório."
                lead="De ponta a ponta, a operação é acompanhada num único lugar. Cada fase se conecta à próxima, sem controles paralelos."
              />
            </Reveal>

            <div className="mt-16 grid gap-10 md:grid-cols-[140px_1fr] md:gap-16">
              <div className="hidden md:block" aria-hidden="true" />
              <div className="relative">
                {/* régua horizontal conectando os passos */}
                <div
                  className="absolute left-0 right-0 top-[34px] hidden h-px md:block"
                  style={{
                    background:
                      'linear-gradient(to right, var(--color-border-default), var(--color-brand-accent), var(--color-border-default))',
                  }}
                  aria-hidden="true"
                />
                <ol className="grid gap-8 md:grid-cols-6 md:gap-4">
                  {flowSteps.map((s, i) => (
                    <Reveal key={s.step} delay={i * 80} as="li">
                      <div className="group">
                        <div
                          className="relative z-10 mb-3 flex h-[68px] w-[68px] items-center justify-center rounded-full border bg-[var(--color-bg-surface)] transition-all duration-300 group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-md)]"
                          style={{
                            borderColor: `color-mix(in oklab, ${accentColor[s.tone]} 28%, var(--color-border-default))`,
                          }}
                        >
                          <span
                            className="technical-number text-[15px] font-medium transition-colors"
                            style={{ color: accentColor[s.tone] }}
                          >
                            {String(i + 1).padStart(2, '0')}
                          </span>
                        </div>
                        <p className="font-[var(--font-display)] text-[16px] font-semibold tracking-tight text-[var(--color-text-primary)]">
                          {s.step}
                        </p>
                        <p className="mt-1 text-[13.5px] leading-[1.5] text-[var(--color-text-secondary)]">
                          {s.desc}
                        </p>
                      </div>
                    </Reveal>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* Módulos em zigzag editorial */}
        <section className="border-b border-[var(--color-border-default)] bg-[var(--color-bg-canvas)]">
          <div className="mx-auto w-full max-w-[1320px] px-8 py-24 md:py-32">
            <Reveal>
              <SectionHeading
                index="02"
                eyebrow="Módulos"
                title="Áreas do produto."
                lead="Cada módulo foi pensado para resolver uma frente da gestão do escritório de arquitetura com clareza operacional."
              />
            </Reveal>

            <div className="mt-20 space-y-20 md:space-y-28">
              {modules.map((m, i) => (
                <Reveal key={m.index} delay={60}>
                  <article
                    className={`group grid gap-10 md:gap-16 ${
                      i % 2 === 0
                        ? 'md:grid-cols-[1.1fr_1fr]'
                        : 'md:grid-cols-[1fr_1.1fr] md:[&>*:first-child]:order-2'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-3">
                        <span
                          className="technical-number text-[13px] font-medium transition-colors"
                          style={{ color: accentColor[m.accent] }}
                        >
                          {m.index}
                        </span>
                        <span
                          className="h-px w-6"
                          style={{ backgroundColor: accentColor[m.accent] }}
                        />
                        <p className="technical-label">{m.eyebrow}</p>
                      </div>
                      <h3 className="mt-5 max-w-[480px] font-[var(--font-display)] text-[30px] font-semibold leading-[1.15] tracking-[-0.015em] text-[var(--color-text-primary)] md:text-[36px]">
                        {m.title}
                      </h3>
                      <p className="mt-4 max-w-[440px] text-[16px] leading-[1.6] text-[var(--color-text-secondary)]">
                        {m.lead}
                      </p>
                    </div>

                    <div>
                      <p className="technical-label">O que entra</p>
                      <ul className="mt-4 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
                        {m.items.map((item) => (
                          <li
                            key={item}
                            className="group/item flex items-start gap-4 py-4 text-[15px] leading-[1.55] text-[var(--color-text-primary)] transition-all hover:pl-2"
                          >
                            <svg
                              viewBox="0 0 12 12"
                              className="mt-1.5 h-3 w-3 shrink-0 transition-transform duration-300 group-hover/item:scale-125"
                              style={{ color: accentColor[m.accent] }}
                              aria-hidden="true"
                            >
                              <path
                                d="M2 6l2.5 2.5L10 3"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.6"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span>{item}</span>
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

        <FinalCta
          eyebrow="Comece agora"
          title="Veja o Prumum aplicado ao seu escritório."
          lead="Crie sua conta gratuitamente em alguns minutos. Se preferir uma demonstração guiada, fale com o time."
          primaryHref="/cadastro"
          primaryLabel="Criar conta grátis"
          secondaryHref="/contato"
          secondaryLabel="Solicitar demonstração"
        />
      </main>
      <SiteFooter />
    </>
  );
}
