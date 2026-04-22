import { Resend } from 'resend';

let _resend: Resend | null = null;
export function getResend(): Resend {
  if (!_resend) {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error('RESEND_API_KEY não configurada');
    _resend = new Resend(key);
  }
  return _resend;
}

const FROM = 'Prumum <noreply@prumum.com>';

// ── helpers ──────────────────────────────────────────────────────────

const roleLabel: Record<string, string> = {
  owner: 'Proprietário',
  admin: 'Administrador',
  manager: 'Gerente',
  member: 'Membro',
};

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
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`.trim();
}

// ── convite de equipe ────────────────────────────────────────────────

interface SendTeamInviteEmailParams {
  to: string;
  companyName: string;
  inviterName: string;
  role: string;
  acceptUrl: string;
}

export async function sendTeamInviteEmail(params: SendTeamInviteEmailParams) {
  const { to, companyName, inviterName, role, acceptUrl } = params;
  const translatedRole = roleLabel[role] ?? role;

  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:20px;font-weight:600;padding-bottom:16px;">
        Convite para a equipe
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        <strong style="color:#1F2937;">${inviterName}</strong> convidou você para fazer parte da equipe de
        <strong style="color:#1F2937;">${companyName}</strong> no Prumum como <strong style="color:#1F2937;">${translatedRole}</strong>.
      </td>
    </tr>
    <tr>
      <td align="center" style="padding-bottom:24px;">
        <a href="${acceptUrl}"
           style="display:inline-block;background:#2F3A4A;color:#FFFFFF;font-size:15px;font-weight:600;text-decoration:none;padding:12px 32px;border-radius:6px;">
          Aceitar convite
        </a>
      </td>
    </tr>
    <tr>
      <td style="color:#98A2B3;font-size:13px;line-height:20px;">
        Se você não esperava este convite, ignore este e-mail.
      </td>
    </tr>
  `);

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `${companyName} te convidou para a equipe no Prumum`,
    html,
  });
}

// ── convite de cliente ───────────────────────────────────────────────

interface SendClientInviteEmailParams {
  to: string;
  companyName: string;
  /** Label do convite (ex: "Esposa") — usado como nome no email. Fallback: clientName. */
  label?: string;
  clientName: string;
  acceptUrl: string;
}

export async function sendClientInviteEmail(params: SendClientInviteEmailParams) {
  const { to, companyName, label, clientName, acceptUrl } = params;
  const greeting = label || clientName;

  const html = baseLayout(`
    <tr>
      <td style="color:#1F2937;font-size:20px;font-weight:600;padding-bottom:8px;">
        Olá, ${greeting}!
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        <strong style="color:#1F2937;">${companyName}</strong> preparou um espaço exclusivo para você
        acompanhar tudo sobre o seu projeto.
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:8px;font-weight:600;">
        No seu portal você encontra:
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:26px;padding-bottom:24px;">
        &bull;&ensp;Fotos e registros da obra<br/>
        &bull;&ensp;Entregas de projeto e materiais visuais<br/>
        &bull;&ensp;Listas de compras<br/>
        &bull;&ensp;Diário da obra atualizado
      </td>
    </tr>
    <tr>
      <td style="color:#475467;font-size:15px;line-height:24px;padding-bottom:24px;">
        Basta clicar no botão abaixo para criar seu acesso e começar a acompanhar.
      </td>
    </tr>
    <tr>
      <td align="center" style="padding-bottom:32px;">
        <a href="${acceptUrl}"
           style="display:inline-block;background:#C46A4A;color:#FFFFFF;font-size:15px;font-weight:600;text-decoration:none;padding:14px 36px;border-radius:6px;">
          Acessar meu portal
        </a>
      </td>
    </tr>
    <tr>
      <td style="border-top:1px solid #E5E7EB;padding-top:20px;color:#98A2B3;font-size:12px;line-height:18px;text-align:center;">
        Enviado por ${companyName} via <strong>Prumum</strong>
      </td>
    </tr>
  `);

  return getResend().emails.send({
    from: FROM,
    to,
    subject: `${companyName} preparou um espaço exclusivo para você`,
    html,
  });
}
