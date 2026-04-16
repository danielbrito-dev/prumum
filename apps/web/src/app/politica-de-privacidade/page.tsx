import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { PageIntro } from '@/components/site/page-intro';
import { LegalLayout, type LegalSection } from '@/components/site/legal-layout';

export const metadata: Metadata = {
  title: 'Política de Privacidade',
  description:
    'Política de privacidade do Prumum — como tratamos dados coletados no site e na plataforma.',
  robots: { index: true, follow: true },
};

const sections: LegalSection[] = [
  {
    id: 'apresentacao',
    title: 'Apresentação',
    body: (
      <>
        <p>
          Esta política explica como o <strong>Prumum</strong> coleta, usa, compartilha
          e protege informações pessoais de visitantes do site e usuários da
          plataforma.
        </p>
        <p>
          Adotamos as melhores práticas de mercado e buscamos total aderência à{' '}
          <strong>Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018)</strong>.
        </p>
      </>
    ),
  },
  {
    id: 'dados-coletados',
    title: 'Dados que coletamos',
    body: (
      <>
        <p>Coletamos dois tipos de informação:</p>
        <ul className="ml-5 list-disc space-y-2">
          <li>
            <strong>Dados fornecidos por você</strong> — nome, e-mail, telefone, nome
            do escritório e mensagens enviadas ao nosso time via formulário de
            contato ou durante o uso da plataforma.
          </li>
          <li>
            <strong>Dados coletados automaticamente</strong> — endereço IP, tipo de
            navegador, sistema operacional, páginas visitadas, tempo de navegação e
            referenciador. Coletados para análise estatística agregada e
            diagnóstico técnico.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'finalidades',
    title: 'Como usamos seus dados',
    body: (
      <>
        <p>Usamos as informações para:</p>
        <ul className="ml-5 list-disc space-y-2">
          <li>Responder contatos e demonstrações solicitadas via formulário.</li>
          <li>Operar, manter e melhorar a plataforma Prumum.</li>
          <li>Entender o uso do site e otimizar o produto com base em dados agregados.</li>
          <li>Cumprir obrigações legais e regulatórias.</li>
          <li>Prevenir fraudes e proteger a segurança da plataforma.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'base-legal',
    title: 'Bases legais (LGPD)',
    body: (
      <>
        <p>
          Tratamos dados pessoais com base nas hipóteses legais previstas na LGPD,
          principalmente:
        </p>
        <ul className="ml-5 list-disc space-y-2">
          <li>
            <strong>Consentimento</strong> — quando você preenche um formulário ou
            aceita cookies não essenciais.
          </li>
          <li>
            <strong>Execução de contrato</strong> — para viabilizar a prestação do
            serviço contratado.
          </li>
          <li>
            <strong>Legítimo interesse</strong> — para melhoria contínua do produto e
            segurança, sempre respeitando seus direitos.
          </li>
          <li>
            <strong>Cumprimento de obrigação legal</strong> — quando exigido por lei
            ou autoridade competente.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'compartilhamento',
    title: 'Compartilhamento com terceiros',
    body: (
      <>
        <p>
          <strong>Não vendemos dados pessoais.</strong> Compartilhamos informações
          apenas com fornecedores que operam a infraestrutura essencial da
          plataforma, sob contratos que exigem confidencialidade e proteção.
        </p>
        <p>Principais operadores:</p>
        <ul className="ml-5 list-disc space-y-2">
          <li>
            <strong>Vercel</strong> — hospedagem da aplicação.
          </li>
          <li>
            <strong>Supabase</strong> — banco de dados, autenticação e armazenamento
            de arquivos.
          </li>
          <li>
            <strong>Resend</strong> — envio de e-mails transacionais.
          </li>
          <li>
            <strong>Google Analytics 4</strong> — análise estatística de uso do site
            (apenas com seu consentimento via banner de cookies).
          </li>
        </ul>
        <p>
          Também poderemos compartilhar dados com autoridades quando exigido por
          lei, ordem judicial ou regulação aplicável.
        </p>
      </>
    ),
  },
  {
    id: 'cookies',
    title: 'Cookies e tecnologias similares',
    body: (
      <>
        <p>
          Usamos cookies para manter sua sessão, entender o uso do site e melhorar a
          experiência. Existem três categorias:
        </p>
        <ul className="ml-5 list-disc space-y-2">
          <li>
            <strong>Essenciais</strong> — indispensáveis para o funcionamento do
            site (autenticação, preferências, segurança). Não dependem de consentimento.
          </li>
          <li>
            <strong>Analíticos</strong> — permitem entender o uso do site de forma
            agregada. Atualmente usamos <strong>Google Analytics 4</strong>. Dependem do
            seu consentimento — só carregamos estes scripts depois que você aceita no
            banner de cookies.
          </li>
          <li>
            <strong>Marketing</strong> — ajudam a mensurar campanhas. Dependem do
            seu consentimento.
          </li>
        </ul>
        <p>
          Você pode rever suas preferências a qualquer momento limpando os cookies
          deste site no seu navegador.
        </p>
      </>
    ),
  },
  {
    id: 'direitos',
    title: 'Seus direitos como titular',
    body: (
      <>
        <p>Você pode, a qualquer momento, exercer os seguintes direitos:</p>
        <ul className="ml-5 list-disc space-y-2">
          <li>Confirmar a existência de tratamento dos seus dados.</li>
          <li>Acessar dados pessoais mantidos por nós.</li>
          <li>Corrigir dados incompletos, inexatos ou desatualizados.</li>
          <li>Solicitar anonimização, bloqueio ou eliminação de dados desnecessários.</li>
          <li>Solicitar portabilidade para outro fornecedor.</li>
          <li>Revogar o consentimento previamente concedido.</li>
          <li>Obter informação sobre compartilhamento com terceiros.</li>
        </ul>
        <p>
          Para exercer qualquer direito, escreva para{' '}
          <a
            href="mailto:contato@prumum.com"
            className="text-[var(--color-text-primary)] underline decoration-[var(--color-border-strong)] underline-offset-4 transition-colors hover:decoration-[var(--color-brand-accent)]"
          >
            contato@prumum.com
          </a>
          . Respondemos em até 15 dias.
        </p>
      </>
    ),
  },
  {
    id: 'retencao',
    title: 'Retenção dos dados',
    body: (
      <p>
        Mantemos dados pessoais pelo tempo necessário para cumprir as finalidades
        descritas nesta política, respeitando obrigações legais e contratuais.
        Após esse período, os dados são eliminados ou anonimizados de forma segura.
      </p>
    ),
  },
  {
    id: 'seguranca',
    title: 'Segurança da informação',
    body: (
      <>
        <p>
          Adotamos medidas técnicas e organizacionais para proteger seus dados
          contra acessos não autorizados, perda, alteração ou destruição, incluindo:
        </p>
        <ul className="ml-5 list-disc space-y-2">
          <li>Criptografia em trânsito (HTTPS/TLS) e em repouso.</li>
          <li>Controle de acesso baseado em função (RBAC) e Row-Level Security.</li>
          <li>Monitoramento contínuo da infraestrutura.</li>
          <li>Backups periódicos e plano de recuperação.</li>
        </ul>
        <p>
          Nenhum sistema é imune a riscos. Em caso de incidente com impacto
          relevante, notificaremos você e a ANPD conforme exigido pela LGPD.
        </p>
      </>
    ),
  },
  {
    id: 'transferencia-internacional',
    title: 'Transferência internacional',
    body: (
      <p>
        Alguns operadores (como Vercel e Supabase) podem processar dados em
        servidores localizados fora do Brasil. Essas transferências respeitam as
        exigências da LGPD e adotam salvaguardas contratuais adequadas.
      </p>
    ),
  },
  {
    id: 'criancas',
    title: 'Crianças e adolescentes',
    body: (
      <p>
        O Prumum é um produto B2B, voltado a escritórios de arquitetura. Não
        coletamos intencionalmente dados de crianças ou adolescentes menores de 18
        anos. Caso identifique tratamento inadvertido, entre em contato e
        excluiremos os dados.
      </p>
    ),
  },
  {
    id: 'atualizacoes',
    title: 'Atualizações desta política',
    body: (
      <>
        <p>
          Esta política pode ser atualizada periodicamente. Sempre que houver
          mudança material, avisaremos no site e, quando apropriado, por e-mail.
          A versão vigente estará sempre disponível nesta página.
        </p>
        <p>
          Consulte também nossos{' '}
          <Link
            href="/termos-de-uso"
            className="text-[var(--color-text-primary)] underline decoration-[var(--color-border-strong)] underline-offset-4 transition-colors hover:decoration-[var(--color-brand-accent)]"
          >
            Termos de Uso
          </Link>
          .
        </p>
      </>
    ),
  },
];

export default function PoliticaPrivacidadePage() {
  return (
    <>
      <SiteHeader />
      <main className="bg-[var(--color-bg-canvas)]">
        <PageIntro
          eyebrow="Institucional"
          title="Política de privacidade"
          lead="Como coletamos, usamos e protegemos suas informações no site e na plataforma Prumum."
        />

        <LegalLayout
          version="v1.0"
          lastUpdated="15 de abril de 2026"
          sections={sections}
          notice={
            <>
              Versão provisória para fase piloto. O texto definitivo passará por
              revisão jurídica antes do lançamento comercial. Em caso de dúvida,
              escreva para contato@prumum.com.
            </>
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
