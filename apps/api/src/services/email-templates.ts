// ── Email templates para envio em massa (admin) ─────────────────────

function baseLayout(content: string) {
  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background:#F9FAFB;font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F9FAFB;padding:40px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#FFFFFF;border-radius:8px;border:1px solid #E5E7EB;padding:40px;">
          ${content}
          <tr>
            <td style="border-top:1px solid #E5E7EB;padding-top:24px;color:#98A2B3;font-size:12px;line-height:18px;text-align:center;">
              Enviado pelo <strong>Prumum</strong> &middot; <a href="https://www.prumum.com" style="color:#98A2B3;text-decoration:underline;">prumum.com</a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}

function ctaButton(label: string, href: string) {
  return `
  <tr>
    <td align="center" style="padding-bottom:32px;">
      <a href="${href}"
         style="display:inline-block;background:#C46A4A;color:#FFFFFF;font-size:15px;font-weight:600;text-decoration:none;padding:14px 36px;border-radius:6px;">
        ${label}
      </a>
    </td>
  </tr>`;
}

// ── 1. Aniversário ──────────────────────────────────────────────────

export function birthdayTemplate(companyName: string): { subject: string; html: string } {
  const html = baseLayout(`
    <tr>
      <td align="center" style="font-size:48px;padding-bottom:16px;">
        &#127874;
      </td>
    </tr>
    <tr>
      <td style="color:#1F2937;font-size:22px;font-weight:600;padding-bottom:16px;text-align:center;">
        Feliz aniversário!
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;text-align:center;">
        A equipe <strong style="color:#2F3A4A;">Prumum</strong> deseja um feliz aniversário para toda a equipe de
        <strong style="color:#2F3A4A;">${companyName}</strong>!
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;text-align:center;">
        Que este novo ciclo traga ainda mais projetos incríveis, clientes satisfeitos e conquistas para celebrar.
        Estamos felizes em fazer parte da sua jornada!
      </td>
    </tr>
    <tr>
      <td style="color:#98A2B3;font-size:14px;line-height:22px;padding-bottom:24px;text-align:center;font-style:italic;">
        Com carinho,<br/>Equipe Prumum
      </td>
    </tr>
  `);

  return { subject: 'Feliz aniversário! 🎂', html };
}

// ── 2. Boas-vindas ──────────────────────────────────────────────────

export function welcomeTemplate(companyName: string): { subject: string; html: string } {
  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:22px;font-weight:600;padding-bottom:16px;">
        Bem-vindo ao Prumum!
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Estamos muito felizes em ter <strong style="color:#2F3A4A;">${companyName}</strong> conosco!
        O Prumum foi feito para simplificar a gestão do seu escritório de arquitetura.
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:8px;font-weight:600;">
        Com o Prumum você pode:
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:26px;padding-bottom:24px;">
        &bull;&ensp;Gerenciar <strong style="color:#1F2937;">projetos</strong> e prazos<br/>
        &bull;&ensp;Organizar <strong style="color:#1F2937;">entregas</strong> com categorias e arquivos<br/>
        &bull;&ensp;Compartilhar o <strong style="color:#1F2937;">portal do cliente</strong> com seus clientes<br/>
        &bull;&ensp;Registrar decisões no <strong style="color:#1F2937;">diário da obra</strong>
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Explore a plataforma e descubra como podemos ajudar seu escritório a crescer.
      </td>
    </tr>
    ${ctaButton('Acessar o Prumum', 'https://www.prumum.com/painel')}
  `);

  return { subject: 'Bem-vindo ao Prumum!', html };
}

// ── 3. Dica: Portal do cliente ──────────────────────────────────────

export function tipsPortalTemplate(companyName: string): { subject: string; html: string } {
  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:20px;font-weight:600;padding-bottom:16px;">
        Dica: Compartilhe o portal com seus clientes
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Olá, <strong style="color:#2F3A4A;">${companyName}</strong>! Você sabia que pode dar acesso aos seus
        clientes para acompanharem o projeto em tempo real?
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:8px;font-weight:600;">
        É simples — basta seguir esses passos:
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:28px;padding-bottom:24px;">
        <strong style="color:#2F3A4A;">1.</strong> Acesse <strong style="color:#1F2937;">Projetos</strong> e selecione o projeto<br/>
        <strong style="color:#2F3A4A;">2.</strong> Clique em <strong style="color:#1F2937;">Editar Cliente</strong><br/>
        <strong style="color:#2F3A4A;">3.</strong> Na seção <strong style="color:#1F2937;">Acesso ao Portal</strong>, clique em <strong style="color:#1F2937;">Convidar</strong><br/>
        <strong style="color:#2F3A4A;">4.</strong> O cliente recebe um link por e-mail para criar acesso
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Seus clientes poderão ver entregas, fotos da obra, listas de compras e o diário — tudo organizado e profissional.
      </td>
    </tr>
    ${ctaButton('Configurar agora', 'https://www.prumum.com/painel/clientes')}
  `);

  return { subject: 'Dica: Compartilhe o portal com seus clientes', html };
}

// ── 4. Dica: Entregas de projeto ────────────────────────────────────

export function tipsDeliveriesTemplate(companyName: string): { subject: string; html: string } {
  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:20px;font-weight:600;padding-bottom:16px;">
        Dica: Organize suas entregas de projeto
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Olá, <strong style="color:#2F3A4A;">${companyName}</strong>! As entregas são o coração de cada projeto.
        Com o Prumum, você pode organizá-las de forma clara e profissional.
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:8px;font-weight:600;">
        O que você pode fazer:
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:26px;padding-bottom:24px;">
        &bull;&ensp;Criar entregas por <strong style="color:#1F2937;">categoria</strong> (plantas, 3D, detalhamentos…)<br/>
        &bull;&ensp;Fazer <strong style="color:#1F2937;">upload de arquivos</strong> em cada entrega<br/>
        &bull;&ensp;Acompanhar o <strong style="color:#1F2937;">status</strong> de cada etapa<br/>
        &bull;&ensp;Compartilhar automaticamente com o cliente via portal
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Quanto mais organizado, mais profissional a experiência do seu cliente.
      </td>
    </tr>
    ${ctaButton('Ver entregas', 'https://www.prumum.com/painel/projetos')}
  `);

  return { subject: 'Dica: Organize suas entregas de projeto', html };
}

// ── 5. Dica: Diário de decisões ─────────────────────────────────────

export function tipsJournalTemplate(companyName: string): { subject: string; html: string } {
  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:20px;font-weight:600;padding-bottom:16px;">
        Dica: Use o diário para registrar decisões
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Olá, <strong style="color:#2F3A4A;">${companyName}</strong>! O diário de obra é uma das ferramentas mais
        valiosas para manter alinhamento com seu cliente.
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:8px;font-weight:600;">
        Use o diário para:
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:26px;padding-bottom:24px;">
        &bull;&ensp;Registrar <strong style="color:#1F2937;">decisões</strong> tomadas em reunião<br/>
        &bull;&ensp;Documentar <strong style="color:#1F2937;">alinhamentos</strong> com o cliente<br/>
        &bull;&ensp;Anotar <strong style="color:#1F2937;">mudanças de escopo</strong> aprovadas<br/>
        &bull;&ensp;Criar um <strong style="color:#1F2937;">histórico</strong> transparente do projeto
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Tudo registrado fica visível no portal do cliente, gerando confiança e profissionalismo.
      </td>
    </tr>
    ${ctaButton('Abrir diário', 'https://www.prumum.com/painel/projetos')}
  `);

  return { subject: 'Dica: Use o diário para registrar decisões', html };
}

// ── 6. Newsletter ───────────────────────────────────────────────────

export function newsletterTemplate(companyName: string, content: string): { subject: string; html: string } {
  const paragraphs = content
    .split('\n')
    .filter((line) => line.trim())
    .map(
      (line) =>
        `<tr><td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:16px;">${line}</td></tr>`,
    )
    .join('\n');

  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:22px;font-weight:600;padding-bottom:8px;">
        Novidades do Prumum
      </td>
    </tr>
    <tr>
      <td style="color:#98A2B3;font-size:13px;line-height:20px;padding-bottom:24px;">
        Para ${companyName}
      </td>
    </tr>
    ${paragraphs}
    <tr>
      <td style="padding-bottom:24px;">&nbsp;</td>
    </tr>
  `);

  return { subject: 'Novidades do Prumum', html };
}

// ── 7. Personalizado ────────────────────────────────────────────────

export function customTemplate(subject: string, content: string, companyName: string): { subject: string; html: string } {
  const paragraphs = content
    .split('\n')
    .filter((line) => line.trim())
    .map(
      (line) =>
        `<tr><td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:16px;">${line}</td></tr>`,
    )
    .join('\n');

  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:22px;font-weight:600;padding-bottom:8px;">
        ${subject}
      </td>
    </tr>
    <tr>
      <td style="color:#98A2B3;font-size:13px;line-height:20px;padding-bottom:24px;">
        Para ${companyName}
      </td>
    </tr>
    ${paragraphs}
    <tr>
      <td style="padding-bottom:24px;">&nbsp;</td>
    </tr>
  `);

  return { subject, html };
}

// ── 8. Embaixador — convite ────────────────────────────────────────

export function ambassadorInviteTemplate(companyName: string, couponCode: string): { subject: string; html: string } {
  const commissionPerReferral = 'R$ 25,00';
  const discountForReferred = '50%';
  const monthlyPrice = 'R$ 500,00';
  const discountedPrice = 'R$ 250,00';

  const html = baseLayout(`
    <tr>
      <td align="center" style="font-size:40px;padding-bottom:8px;">
        &#11088;
      </td>
    </tr>
    <tr>
      <td style="color:#1F2937;font-size:22px;font-weight:700;padding-bottom:8px;text-align:center;">
        Você é um Embaixador Prumum!
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;text-align:center;">
        Parabéns, <strong style="color:#2F3A4A;">${companyName}</strong>! Você foi selecionado como embaixador
        da plataforma Prumum.
      </td>
    </tr>

    <tr>
      <td style="color:#1F2937;font-size:17px;font-weight:600;padding-bottom:12px;">
        O que isso significa?
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:26px;padding-bottom:24px;">
        Como embaixador, você tem um <strong style="color:#1F2937;">cupom exclusivo</strong> para compartilhar
        com outros escritórios de arquitetura. Quando alguém se cadastra no Prumum usando o seu cupom:
      </td>
    </tr>
    <tr>
      <td style="padding-bottom:24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E7EB;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background:#FFF7E6;padding:16px 20px;border-bottom:1px solid #E5E7EB;">
              <strong style="color:#C58A1C;font-size:13px;text-transform:uppercase;letter-spacing:0.06em;">Benefício para quem usa seu cupom</strong>
              <div style="color:#1F2937;font-size:16px;font-weight:600;margin-top:4px;">
                ${discountForReferred} de desconto — paga ${discountedPrice}/mês em vez de ${monthlyPrice}
              </div>
            </td>
          </tr>
          <tr>
            <td style="background:#ECFDF3;padding:16px 20px;">
              <strong style="color:#2E7D5B;font-size:13px;text-transform:uppercase;letter-spacing:0.06em;">Sua comissão por cada indicado</strong>
              <div style="color:#1F2937;font-size:16px;font-weight:600;margin-top:4px;">
                ${commissionPerReferral}/mês por cada escritório ativo
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td style="color:#1F2937;font-size:17px;font-weight:600;padding-bottom:12px;">
        Seu cupom exclusivo
      </td>
    </tr>
    <tr>
      <td style="padding-bottom:24px;">
        <div style="background:#F7F6F2;border:2px dashed #C46A4A;border-radius:8px;padding:20px;text-align:center;">
          <div style="font-family:monospace;font-size:28px;font-weight:700;letter-spacing:0.1em;color:#C46A4A;">
            ${couponCode}
          </div>
          <div style="color:#98A2B3;font-size:13px;margin-top:8px;">
            Compartilhe este código com outros escritórios
          </div>
        </div>
      </td>
    </tr>

    <tr>
      <td style="color:#1F2937;font-size:17px;font-weight:600;padding-bottom:12px;">
        Como funciona?
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:26px;padding-bottom:24px;">
        <strong style="color:#1F2937;">1.</strong> Compartilhe seu cupom com escritórios que podem se beneficiar do Prumum<br/>
        <strong style="color:#1F2937;">2.</strong> O escritório se cadastra e aplica o cupom na hora de assinar<br/>
        <strong style="color:#1F2937;">3.</strong> Ele paga ${discountedPrice}/mês (desconto de ${discountForReferred}) por 12 meses<br/>
        <strong style="color:#1F2937;">4.</strong> Você recebe ${commissionPerReferral}/mês por cada indicado ativo
      </td>
    </tr>

    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Quanto mais escritórios você indicar, mais você ganha. E o melhor: <strong style="color:#2E7D5B;">como embaixador, sua mensalidade é gratuita</strong>.
      </td>
    </tr>

    ${ctaButton('Acessar meu painel', 'https://www.prumum.com/painel/configuracoes')}
  `);

  return { subject: '⭐ Você é um Embaixador Prumum! Seu cupom exclusivo está aqui', html };
}

// ── 9. Embaixador — como ganhar mais ───────────────────────────────

// ── Notificação de novo material ao cliente ───────────────────────

const sectionIcons: Record<string, string> = {
  'Entregas': '&#128230;',
  'Imagens e 3D': '&#128247;',
  'Lista de compras': '&#128722;',
  'Diário': '&#128221;',
};

export function newItemNotificationTemplate(params: {
  clientName: string;
  companyName: string;
  projectName: string;
  sectionLabel: string;
  itemTitle: string;
}): { subject: string; html: string } {
  const icon = sectionIcons[params.sectionLabel] ?? '&#128196;';

  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:22px;font-weight:600;padding-bottom:16px;">
        Novo material disponível
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Olá, <strong style="color:#2F3A4A;">${params.clientName}</strong>!
        <strong style="color:#2F3A4A;">${params.companyName}</strong> adicionou um novo item ao seu projeto
        <strong style="color:#2F3A4A;">${params.projectName}</strong>.
      </td>
    </tr>
    <tr>
      <td style="padding-bottom:24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E7EB;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background:#F9FAFB;padding:16px 20px;">
              <div style="font-size:13px;color:#98A2B3;margin-bottom:6px;">
                ${icon} ${params.sectionLabel}
              </div>
              <div style="font-size:16px;font-weight:600;color:#1F2937;">
                ${params.itemTitle}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Acesse o portal para visualizar o conteúdo completo.
      </td>
    </tr>
    ${ctaButton('Ver no portal', 'https://www.prumum.com/cliente')}
  `);

  return { subject: `${params.companyName} adicionou um novo material ao seu projeto`, html };
}

// ── Notificação: fase aguardando aprovação do cliente ────────────

export function stageApprovalRequestTemplate(params: {
  clientName: string;
  companyName: string;
  projectName: string;
  stageName: string;
  portalUrl: string;
}): { subject: string; html: string } {
  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:22px;font-weight:600;padding-bottom:16px;">
        Uma fase aguarda sua aprovação
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Olá, <strong style="color:#2F3A4A;">${params.clientName}</strong>!
        <strong style="color:#2F3A4A;">${params.companyName}</strong> concluiu uma nova fase do projeto
        <strong style="color:#2F3A4A;">${params.projectName}</strong> e está aguardando sua avaliação.
      </td>
    </tr>
    <tr>
      <td style="padding-bottom:24px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E7EB;border-radius:8px;overflow:hidden;">
          <tr>
            <td style="background:#FFF7E6;padding:16px 20px;border-left:4px solid #C58A1C;">
              <div style="font-size:12px;color:#98A2B3;text-transform:uppercase;letter-spacing:0.08em;margin-bottom:6px;">
                Fase concluída
              </div>
              <div style="font-size:16px;font-weight:600;color:#1F2937;">
                ${params.stageName}
              </div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Acesse o portal para revisar e aprovar — ou solicitar uma revisão caso precise de ajustes.
      </td>
    </tr>
    ${ctaButton('Ver fase no portal', params.portalUrl)}
  `);

  return {
    subject: `Sua aprovação é necessária — ${params.projectName}`,
    html,
  };
}

// ── 9. Embaixador — como ganhar mais ───────────────────────────────

export function ambassadorTipsTemplate(companyName: string, couponCode: string): { subject: string; html: string } {
  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:22px;font-weight:700;padding-bottom:16px;">
        Dicas para ganhar mais como Embaixador
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Olá, <strong style="color:#2F3A4A;">${companyName}</strong>! Separamos algumas dicas para você
        aproveitar ao máximo o programa de embaixadores.
      </td>
    </tr>

    <tr>
      <td style="color:#1F2937;font-size:16px;font-weight:600;padding-bottom:8px;">
        &#128172; Indique para quem você conhece
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:20px;">
        Colegas de faculdade, parceiros de obra, escritórios que você admira. Todo escritório de arquitetura
        que ainda usa planilhas e WhatsApp para gerenciar projetos é um potencial indicado.
      </td>
    </tr>

    <tr>
      <td style="color:#1F2937;font-size:16px;font-weight:600;padding-bottom:8px;">
        &#128241; Compartilhe nas redes
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:20px;">
        Poste no Instagram, LinkedIn ou grupos de WhatsApp de arquitetura. Fale sobre como o Prumum
        melhorou a organização do seu escritório e compartilhe seu cupom.
      </td>
    </tr>

    <tr>
      <td style="color:#1F2937;font-size:16px;font-weight:600;padding-bottom:8px;">
        &#127891; Mostre na prática
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Nada convence mais do que ver funcionando. Mostre o portal do cliente, as entregas organizadas,
        o diário de obra. Quando o outro escritório vê, ele quer.
      </td>
    </tr>

    <tr>
      <td style="padding-bottom:24px;">
        <div style="background:#F7F6F2;border:2px dashed #C46A4A;border-radius:8px;padding:16px;text-align:center;">
          <div style="color:#98A2B3;font-size:12px;margin-bottom:4px;">Seu cupom</div>
          <div style="font-family:monospace;font-size:24px;font-weight:700;letter-spacing:0.1em;color:#C46A4A;">
            ${couponCode}
          </div>
        </div>
      </td>
    </tr>

    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Lembre-se: cada indicado que assinar, você recebe <strong style="color:#2E7D5B;">R$ 25,00/mês</strong>
        enquanto ele estiver ativo. 10 indicados = <strong style="color:#2E7D5B;">R$ 250,00/mês</strong> de renda extra.
      </td>
    </tr>

    ${ctaButton('Ver meus indicados', 'https://www.prumum.com/painel/configuracoes')}
  `);

  return { subject: 'Dicas para ganhar mais como Embaixador Prumum', html };
}
