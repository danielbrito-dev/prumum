import { createServiceSupabase } from '../supabase';
import { getResend } from './email.service';
import { newItemNotificationTemplate, stageApprovalRequestTemplate } from './email-templates';

export async function notifyClientOnNewItem(params: {
  companyId: string;
  projectId: string;
  sectionLabel: string;
  itemTitle: string;
  visibility: string;
}) {
  // Só notifica se visibilidade é 'client'
  if (params.visibility !== 'client') return;

  const service = createServiceSupabase();

  // Verifica se a company tem notificações habilitadas
  const { data: company } = await service
    .from('companies')
    .select('name, notify_client_on_new_item')
    .eq('id', params.companyId)
    .single();

  if (!company?.notify_client_on_new_item) return;

  // Busca projeto + client_id
  const { data: project } = await service
    .from('projects')
    .select('name, client_id')
    .eq('id', params.projectId)
    .single();

  if (!project?.client_id) return;

  // Busca nome do cliente
  const { data: client } = await service
    .from('clients')
    .select('name')
    .eq('id', project.client_id)
    .single();

  // Busca todos os usuários com client_access ativo para este cliente
  const { data: accesses } = await service
    .from('client_access')
    .select('user_id')
    .eq('client_id', project.client_id)
    .eq('status', 'active');

  if (!accesses || accesses.length === 0) return;

  const userIds = accesses.map((a) => a.user_id);
  const { data: users } = await service
    .from('users')
    .select('email, name')
    .in('id', userIds);

  if (!users || users.length === 0) return;

  const resend = getResend();

  // Envia para cada usuário (fire-and-forget)
  for (const user of users) {
    if (!user.email) continue;
    const { subject, html } = newItemNotificationTemplate({
      clientName: user.name ?? client?.name ?? 'Cliente',
      companyName: company.name,
      projectName: project.name,
      sectionLabel: params.sectionLabel,
      itemTitle: params.itemTitle,
    });

    resend.emails
      .send({
        from: 'Prumum <noreply@prumum.com>',
        to: user.email,
        subject,
        html,
      })
      .catch(console.error);
  }
}

/**
 * Envia e-mail ao(s) cliente(s) quando uma fase foi concluída e está aguardando aprovação.
 * Fire-and-forget: falhas não devem bloquear a mutation.
 */
export async function notifyClientOnStageApproval(params: {
  projectId: string;
  stageName: string;
}) {
  const service = createServiceSupabase();

  const { data: project } = await service
    .from('projects')
    .select('name, client_id, company_id')
    .eq('id', params.projectId)
    .single();

  if (!project?.client_id) return;

  const [{ data: company }, { data: client }] = await Promise.all([
    service.from('companies').select('name').eq('id', project.company_id).single(),
    service.from('clients').select('name').eq('id', project.client_id).single(),
  ]);

  if (!company) return;

  const { data: accesses } = await service
    .from('client_access')
    .select('user_id')
    .eq('client_id', project.client_id)
    .eq('status', 'active');

  if (!accesses || accesses.length === 0) return;

  const userIds = accesses.map((a) => a.user_id);
  const { data: users } = await service
    .from('users')
    .select('email, name')
    .in('id', userIds);

  if (!users || users.length === 0) return;

  const webUrl = process.env.WEB_URL ?? 'https://www.prumum.com';
  const portalUrl = `${webUrl}/cliente/${params.projectId}/fases`;

  const resend = getResend();
  for (const user of users) {
    if (!user.email) continue;
    const { subject, html } = stageApprovalRequestTemplate({
      clientName: user.name ?? client?.name ?? 'Cliente',
      companyName: company.name,
      projectName: project.name,
      stageName: params.stageName,
      portalUrl,
    });

    resend.emails
      .send({
        from: 'Prumum <noreply@prumum.com>',
        to: user.email,
        subject,
        html,
      })
      .catch(console.error);
  }
}
