import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteHeader } from '@/components/site/site-header';
import { SiteFooter } from '@/components/site/site-footer';
import { PageIntro } from '@/components/site/page-intro';
import { LegalLayout, type LegalSection } from '@/components/site/legal-layout';

export const metadata: Metadata = {
  title: 'Termos de Uso',
  description:
    'Termos de uso do Prumum — condições para uso do site e da plataforma de gestão.',
  robots: { index: true, follow: true },
};

const sections: LegalSection[] = [
  {
    id: 'aceitacao',
    title: 'Aceitação destes termos',
    body: (
      <>
        <p>
          Ao acessar o site <strong>prumum.com</strong> ou utilizar a plataforma
          Prumum, você concorda integralmente com estes Termos de Uso e com a
          nossa{' '}
          <Link
            href="/politica-de-privacidade"
            className="text-[var(--color-text-primary)] underline decoration-[var(--color-border-strong)] underline-offset-4 transition-colors hover:decoration-[var(--color-brand-accent)]"
          >
            Política de Privacidade
          </Link>
          .
        </p>
        <p>
          Se não concordar com algum ponto destes termos, por favor não utilize o
          site ou a plataforma.
        </p>
      </>
    ),
  },
  {
    id: 'quem-somos',
    title: 'Sobre o Prumum',
    body: (
      <p>
        O <strong>Prumum</strong> é um software de gestão para escritórios de
        arquitetura. Oferecemos a plataforma como serviço de assinatura (SaaS) e
        disponibilizamos um site institucional para apresentação do produto,
        contato e materiais informativos.
      </p>
    ),
  },
  {
    id: 'elegibilidade',
    title: 'Elegibilidade para uso',
    body: (
      <>
        <p>
          Para usar a plataforma Prumum, você deve ter pelo menos 18 anos e ter
          capacidade legal para celebrar contratos. Empresas e profissionais
          autônomos podem contratar o serviço em nome próprio.
        </p>
        <p>
          Ao criar uma conta, você declara que as informações fornecidas são
          verdadeiras, completas e atualizadas.
        </p>
      </>
    ),
  },
  {
    id: 'conta-responsabilidade',
    title: 'Conta e responsabilidade',
    body: (
      <>
        <p>
          Você é responsável por manter a confidencialidade das credenciais de
          acesso à sua conta e por toda atividade realizada sob ela.
        </p>
        <ul className="ml-5 list-disc space-y-2">
          <li>Não compartilhe sua senha com terceiros não autorizados.</li>
          <li>
            Notifique-nos imediatamente em caso de uso não autorizado da sua conta.
          </li>
          <li>
            Escritórios podem gerenciar múltiplos usuários; cada um com
            permissões específicas.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'uso-permitido',
    title: 'Uso permitido',
    body: (
      <>
        <p>
          Você pode usar o Prumum para gerenciar operações legítimas do seu
          escritório de arquitetura, conforme a descrição do serviço e a sua
          assinatura.
        </p>
        <p>Você concorda em não:</p>
        <ul className="ml-5 list-disc space-y-2">
          <li>Usar a plataforma para atividades ilegais ou que violem direitos de terceiros.</li>
          <li>Fazer engenharia reversa, descompilar ou tentar burlar medidas de segurança.</li>
          <li>Coletar dados de outros usuários sem autorização.</li>
          <li>Sobrecarregar a infraestrutura com cargas automatizadas não autorizadas.</li>
          <li>Usar o serviço para competir diretamente contra o Prumum.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'conteudo-cliente',
    title: 'Conteúdo que você envia',
    body: (
      <>
        <p>
          Você mantém todos os direitos sobre o conteúdo que envia para a
          plataforma (clientes cadastrados, projetos, documentos, arquivos, etc.).
        </p>
        <p>
          Ao usar o serviço, você concede ao Prumum uma licença limitada,
          não-exclusiva e revogável para armazenar, processar e exibir esse
          conteúdo exclusivamente com o objetivo de fornecer o serviço contratado.
        </p>
        <p>
          Você é o único responsável pelo conteúdo que envia, inclusive por
          garantir que possui o direito de fazê-lo.
        </p>
      </>
    ),
  },
  {
    id: 'propriedade-intelectual',
    title: 'Propriedade intelectual do Prumum',
    body: (
      <p>
        Todo o software, código-fonte, design, marca, logotipos, textos e demais
        materiais do Prumum são de propriedade exclusiva do Prumum ou de seus
        licenciadores. Nada nestes termos transfere a você qualquer direito de
        propriedade intelectual além da licença de uso do serviço.
      </p>
    ),
  },
  {
    id: 'assinatura-pagamento',
    title: 'Assinatura e pagamento',
    body: (
      <>
        <p>
          O Prumum será disponibilizado em modelo de assinatura recorrente após o
          lançamento comercial. Durante a fase piloto, o uso poderá ser oferecido
          sem cobrança ou sob condições específicas acordadas individualmente.
        </p>
        <p>
          Quando ativa a cobrança, os preços, ciclos e condições serão apresentados
          no momento da contratação. Mudanças de preço serão comunicadas com pelo
          menos 30 dias de antecedência.
        </p>
      </>
    ),
  },
  {
    id: 'suspensao-encerramento',
    title: 'Suspensão e encerramento',
    body: (
      <>
        <p>
          Podemos suspender ou encerrar seu acesso, com ou sem aviso prévio, em
          caso de:
        </p>
        <ul className="ml-5 list-disc space-y-2">
          <li>Violação destes termos ou da legislação aplicável.</li>
          <li>Inadimplência na assinatura, após tentativas razoáveis de contato.</li>
          <li>Uso indevido que coloque em risco a plataforma ou outros usuários.</li>
        </ul>
        <p>
          Você pode encerrar a assinatura a qualquer momento. Manteremos seus
          dados disponíveis por um período razoável para exportação antes da
          exclusão definitiva.
        </p>
      </>
    ),
  },
  {
    id: 'disponibilidade',
    title: 'Disponibilidade do serviço',
    body: (
      <p>
        Empenhamos esforço razoável para manter a plataforma estável e disponível.
        No entanto, o serviço pode passar por manutenções programadas, atualizações
        ou interrupções excepcionais. Não garantimos disponibilidade ininterrupta,
        mas buscamos minimizar impactos e comunicar com transparência.
      </p>
    ),
  },
  {
    id: 'limitacao-responsabilidade',
    title: 'Limitação de responsabilidade',
    body: (
      <p>
        Na máxima extensão permitida por lei, o Prumum não responde por danos
        indiretos, lucros cessantes, perda de dados decorrente de negligência do
        usuário ou eventos fora do nosso controle razoável. Nossa responsabilidade
        total eventual fica limitada ao valor pago pela assinatura nos 12 meses
        anteriores ao evento.
      </p>
    ),
  },
  {
    id: 'alteracoes',
    title: 'Alterações destes termos',
    body: (
      <p>
        Podemos atualizar estes Termos de Uso periodicamente. Mudanças materiais
        serão comunicadas no site e, quando apropriado, por e-mail. O uso contínuo
        do serviço após a atualização será entendido como aceite dos novos termos.
      </p>
    ),
  },
  {
    id: 'lei-foro',
    title: 'Lei aplicável e foro',
    body: (
      <p>
        Estes termos são regidos pelas leis da República Federativa do Brasil.
        Fica eleito o foro da Comarca de Recife/PE para dirimir qualquer
        controvérsia, salvo disposição legal em contrário.
      </p>
    ),
  },
];

export default function TermosDeUsoPage() {
  return (
    <>
      <SiteHeader />
      <main className="bg-[var(--color-bg-canvas)]">
        <PageIntro
          eyebrow="Institucional"
          title="Termos de uso"
          lead="Condições para uso do site Prumum e da plataforma de gestão."
        />

        <LegalLayout
          version="v1.0"
          lastUpdated="15 de abril de 2026"
          sections={sections}
          notice={
            <>
              Versão provisória para fase piloto. O texto definitivo passará por
              revisão jurídica antes do lançamento comercial.
            </>
          }
        />
      </main>
      <SiteFooter />
    </>
  );
}
