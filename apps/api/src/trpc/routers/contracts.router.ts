import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatDatePtBr(iso: string): string {
  const months = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  const d = new Date(iso);
  return `${d.getDate()} de ${months[d.getMonth()]} de ${d.getFullYear()}`;
}

function formatAddress(prefix: string, obj: Record<string, string | null>): string {
  const parts = [
    obj[`${prefix}_street`],
    obj[`${prefix}_number`] ? `nº ${obj[`${prefix}_number`]}` : null,
    obj[`${prefix}_neighborhood`],
    obj[`${prefix}_city`],
    obj[`${prefix}_state`] ? `${obj[`${prefix}_state`]}` : null,
    obj[`${prefix}_zip`] ? `CEP: ${obj[`${prefix}_zip`]}` : null,
  ].filter(Boolean);
  return parts.join(', ');
}

export const contractsRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid(), projectId: z.string().uuid().optional() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      let query = ctx.supabase
        .from('contracts')
        .select('id, title, status, value, signature_status, created_at, updated_at')
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: false });
      if (input.projectId) query = query.eq('project_id', input.projectId);
      const { data, error } = await query;
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  get: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('contracts')
        .select('*')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();
      if (error || !data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Contrato não encontrado.' });
      return data;
    }),

  create: authedProcedure
    .input(z.object({
      companyId: z.string().uuid(),
      projectId: z.string().uuid(),
      clientId: z.string().uuid(),
      templateId: z.string().uuid(),
      title: z.string().trim().min(1),
      value: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Fetch all data needed for variable substitution
      const [templateRes, companyRes, clientRes, projectRes, roomsRes, userRes] = await Promise.all([
        ctx.supabase.from('contract_templates').select('content').eq('id', input.templateId).single(),
        ctx.supabase.from('companies').select('*').eq('id', input.companyId).single(),
        ctx.supabase.from('clients').select('*').eq('id', input.clientId).single(),
        ctx.supabase.from('projects').select('*').eq('id', input.projectId).single(),
        ctx.supabase.from('project_rooms').select('name').eq('project_id', input.projectId).order('sort_order', { ascending: true }),
        ctx.supabase.from('users').select('name, title').eq('id', ctx.user.id).single(),
      ]);

      if (!templateRes.data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Template não encontrado.' });
      if (!companyRes.data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Empresa não encontrada.' });
      if (!clientRes.data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Cliente não encontrado.' });
      if (!projectRes.data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Projeto não encontrado.' });

      const company = companyRes.data;
      const client = clientRes.data;
      const project = projectRes.data;
      const rooms = (roomsRes.data ?? []).map((r: { name: string }) => r.name);
      const user = userRes.data;

      // Variable substitution
      let content = templateRes.data.content;

      const vars: Record<string, string> = {
        // Empresa
        'empresa_nome': company.name ?? '',
        'empresa_cnpj': company.cnpj ?? '',
        'empresa_endereco': formatAddress('address', company as unknown as Record<string, string | null>),
        'empresa_telefone': company.phone ?? '',
        'empresa_email': company.email ?? '',
        // Cliente
        'cliente_nome': client.name ?? '',
        'cliente_cpf': client.document ?? '',
        'cliente_email': client.email ?? '',
        'cliente_telefone': client.phone ?? '',
        'cliente_endereco': formatAddress('billing', client as unknown as Record<string, string | null>),
        // Projeto
        'projeto_nome': project.name ?? '',
        'projeto_endereco': formatAddress('address', project as unknown as Record<string, string | null>),
        'projeto_comodos': rooms.join(', ') || 'Não especificado',
        // Contrato
        'contrato_valor': input.value ? formatCurrency(input.value) : 'A definir',
        'contrato_data': formatDatePtBr(new Date().toISOString()),
        'contrato_cidade': company.address_city ?? project.address_city ?? 'Recife',
        // Responsável
        'responsavel_nome': user?.name ?? '',
        'responsavel_titulo': user?.title ?? 'Arquiteto(a)',
      };

      for (const [key, val] of Object.entries(vars)) {
        content = content.replace(new RegExp(`\\[${key}\\]`, 'gi'), val);
      }

      // Save contract
      const { data, error } = await ctx.supabase
        .from('contracts')
        .insert({
          company_id: input.companyId,
          project_id: input.projectId,
          client_id: input.clientId,
          template_id: input.templateId,
          title: input.title,
          content,
          value: input.value ?? null,
          created_by_user_id: ctx.user.id,
        })
        .select('id, title, content, status, value, created_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao gerar contrato.' });
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      title: z.string().trim().min(1).optional(),
      content: z.string().optional(),
      status: z.enum(['draft', 'sent', 'signed', 'cancelled']).optional(),
      value: z.number().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Buscar status atual antes de atualizar (para detectar transições)
      const { data: current } = await ctx.supabase
        .from('contracts')
        .select('status, project_id')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      const previousStatus = current?.status;

      // Automação: registrar timestamps de transição de status
      const nowIso = new Date().toISOString();
      const sentAtUpdate =
        input.status === 'sent' && previousStatus !== 'sent' ? { sent_at: nowIso } : {};
      const signedAtUpdate =
        input.status === 'signed' && previousStatus !== 'signed' ? { signed_at: nowIso } : {};

      const { data, error } = await ctx.supabase
        .from('contracts')
        .update({
          ...(input.title !== undefined && { title: input.title }),
          ...(input.content !== undefined && { content: input.content }),
          ...(input.status !== undefined && { status: input.status }),
          ...(input.value !== undefined && { value: input.value }),
          ...sentAtUpdate,
          ...signedAtUpdate,
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, title, content, status, value')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar.' });

      // Automação: contrato assinado → ativar projeto (draft → active)
      if (input.status === 'signed' && previousStatus !== 'signed' && current?.project_id) {
        await ctx.supabase
          .from('projects')
          .update({ status: 'active' })
          .eq('id', current.project_id)
          .eq('company_id', input.companyId)
          .eq('status', 'draft'); // só promove se ainda estiver em draft
      }

      return data;
    }),

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      // Only allow deleting drafts
      const { error } = await ctx.supabase
        .from('contracts')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .eq('status', 'draft');
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
