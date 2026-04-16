'use server';

import { z } from 'zod';
import { Resend } from 'resend';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome completo.'),
  email: z.string().trim().email('E-mail inválido.'),
  office: z.string().trim().min(2, 'Informe o nome do escritório.'),
  size: z.enum(['solo', '2-5', '6-15', '16-30', '30+'], {
    errorMap: () => ({ message: 'Selecione o tamanho do escritório.' }),
  }),
  message: z.string().trim().max(2000).optional().or(z.literal('')),
  honeypot: z.string().max(0, 'Bot detectado.').optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;

export type ContactActionResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: Partial<Record<keyof ContactInput, string>> };

const officeSizeLabel: Record<ContactInput['size'], string> = {
  solo: 'Autônomo / solo',
  '2-5': '2 a 5 pessoas',
  '6-15': '6 a 15 pessoas',
  '16-30': '16 a 30 pessoas',
  '30+': 'Mais de 30',
};

const CONTACT_TO = process.env.CONTACT_EMAIL_TO ?? 'contato@prumum.com';
const CONTACT_FROM =
  process.env.CONTACT_EMAIL_FROM ?? 'Prumum <contato@prumum.com>';

export async function submitContact(
  _prev: ContactActionResult | null,
  formData: FormData,
): Promise<ContactActionResult> {
  const raw = Object.fromEntries(formData.entries());
  const parsed = contactSchema.safeParse(raw);

  if (!parsed.success) {
    const fieldErrors: Partial<Record<keyof ContactInput, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as keyof ContactInput | undefined;
      if (field && !fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return {
      ok: false,
      error: 'Revise os campos destacados.',
      fieldErrors,
    };
  }

  const data = parsed.data;

  // Honeypot silencioso — se acionado, fingimos sucesso pra bot.
  if (data.honeypot) return { ok: true };

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    // eslint-disable-next-line no-console
    console.warn('[contato] RESEND_API_KEY não configurada; lead não foi enviado.');
    return {
      ok: false,
      error:
        'Não foi possível enviar agora. Escreva direto para contato@prumum.com.',
    };
  }

  const resend = new Resend(apiKey);

  const subject = `Novo contato · ${data.office} (${officeSizeLabel[data.size]})`;
  const lines = [
    `Nome: ${data.name}`,
    `E-mail: ${data.email}`,
    `Escritório: ${data.office}`,
    `Tamanho: ${officeSizeLabel[data.size]}`,
    data.message ? `\nMensagem:\n${data.message}` : '\nMensagem: (vazia)',
  ];

  try {
    const { error } = await resend.emails.send({
      from: CONTACT_FROM,
      to: [CONTACT_TO],
      replyTo: data.email,
      subject,
      text: lines.join('\n'),
    });

    if (error) {
      // eslint-disable-next-line no-console
      console.error('[contato] Resend error:', error);
      return {
        ok: false,
        error:
          'Não conseguimos enviar sua mensagem agora. Tente novamente ou escreva para contato@prumum.com.',
      };
    }

    return { ok: true };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[contato] unexpected error:', err);
    return {
      ok: false,
      error: 'Erro inesperado. Escreva para contato@prumum.com.',
    };
  }
}
