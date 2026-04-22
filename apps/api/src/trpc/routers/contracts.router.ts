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

const numberWords: Record<number, string> = { 6: 'seis', 12: 'doze', 18: 'dezoito', 24: 'vinte e quatro' };
function formatDuration(months: number): string {
  const word = numberWords[months] ?? String(months);
  return `${months} (${word}) meses`;
}

export const contractsRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid(), projectId: z.string().uuid().optional() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      let query = ctx.supabase
        .from('contracts')
        .select('id, title, status, value, starts_at, expires_at, duration_months, signature_status, paused_at, created_at, updated_at')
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
      durationMonths: z.number().int().min(1).optional(),
      startsAt: z.string().optional(), // YYYY-MM-DD
      serviceIds: z.array(z.object({
        serviceId: z.string().uuid(),
        customPrice: z.number().optional(),
        customDurationDays: z.number().int().positive().optional(),
      })).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Fetch all data needed for variable substitution
      const [templateRes, companyRes, clientRes, projectRes, roomsRes, userRes, servicesRes] = await Promise.all([
        ctx.supabase.from('contract_templates').select('content').eq('id', input.templateId).single(),
        ctx.supabase.from('companies').select('*').eq('id', input.companyId).single(),
        ctx.supabase.from('clients').select('*').eq('id', input.clientId).single(),
        ctx.supabase.from('projects').select('*').eq('id', input.projectId).single(),
        ctx.supabase.from('project_rooms').select('name').eq('project_id', input.projectId).order('sort_order', { ascending: true }),
        ctx.supabase.from('users').select('name, title').eq('id', ctx.user.id).single(),
        // Buscar serviços selecionados para substituição de variáveis
        input.serviceIds && input.serviceIds.length > 0
          ? ctx.supabase
              .from('services')
              .select('id, name, category, default_price')
              .in('id', input.serviceIds.map((s) => s.serviceId))
          : Promise.resolve({ data: [] as { id: string; name: string; category: string | null; default_price: number | null }[], error: null }),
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
      const selectedServices = servicesRes.data ?? [];

      // Calcular expires_at a partir de starts_at + duration_months
      let expiresAt: string | null = null;
      if (input.startsAt && input.durationMonths) {
        const start = new Date(input.startsAt + 'T12:00:00Z');
        start.setMonth(start.getMonth() + input.durationMonths);
        expiresAt = start.toISOString().split('T')[0] as string;
      }

      // Formatar lista de serviços agrupados por categoria
      let servicesText = 'Não especificado';
      if (selectedServices.length > 0 && input.serviceIds) {
        const priceMap = new Map(input.serviceIds.map((s) => [s.serviceId, s.customPrice]));
        const grouped: Record<string, string[]> = {};
        for (const svc of selectedServices) {
          const cat = svc.category ?? 'GERAL';
          if (!grouped[cat]) grouped[cat] = [];
          const customPrice = priceMap.get(svc.id);
          const price = customPrice ?? svc.default_price;
          const priceStr = price != null ? ` — ${formatCurrency(price)}` : '';
          grouped[cat]!.push(`• ${svc.name}${priceStr}`);
        }
        servicesText = Object.entries(grouped)
          .map(([cat, items]) => `${cat}:\n${items.join('\n')}`)
          .join('\n\n');
      }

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
        'contrato_servicos': servicesText,
        'contrato_duracao': input.durationMonths ? formatDuration(input.durationMonths) : 'A definir',
        'contrato_inicio': input.startsAt ? formatDatePtBr(input.startsAt) : 'A definir',
        'contrato_vencimento': expiresAt ? formatDatePtBr(expiresAt) : 'A definir',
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
          starts_at: input.startsAt ?? null,
          expires_at: expiresAt,
          duration_months: input.durationMonths ?? null,
          created_by_user_id: ctx.user.id,
        })
        .select('id, title, content, status, value, starts_at, expires_at, duration_months, created_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao gerar contrato.' });

      // Inserir serviços vinculados ao contrato
      if (data && input.serviceIds && input.serviceIds.length > 0) {
        const rows = input.serviceIds.map((s, i) => ({
          contract_id: data.id,
          service_id: s.serviceId,
          company_id: input.companyId,
          custom_price: s.customPrice ?? null,
          custom_duration_days: s.customDurationDays ?? null,
          sort_order: i,
        }));
        await ctx.supabase.from('contract_services').insert(rows);
      }

      return data;
    }),

  listServices: authedProcedure
    .input(z.object({ contractId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('contract_services')
        .select('id, service_id, custom_name, custom_price, custom_duration_days, sort_order')
        .eq('contract_id', input.contractId)
        .eq('company_id', input.companyId)
        .order('sort_order', { ascending: true });
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data ?? [];
    }),

  // Regenerar conteúdo do contrato a partir de outro template
  regenerateFromTemplate: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      templateId: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Buscar contrato atual + dados relacionados
      const { data: contract } = await ctx.supabase
        .from('contracts')
        .select('id, company_id, project_id, client_id, value, duration_months, starts_at')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (!contract) throw new TRPCError({ code: 'NOT_FOUND', message: 'Contrato não encontrado.' });

      const [templateRes, companyRes, clientRes, projectRes, roomsRes, userRes, contractSvcsRes] = await Promise.all([
        ctx.supabase.from('contract_templates').select('content').eq('id', input.templateId).single(),
        ctx.supabase.from('companies').select('*').eq('id', input.companyId).single(),
        ctx.supabase.from('clients').select('*').eq('id', contract.client_id).single(),
        ctx.supabase.from('projects').select('*').eq('id', contract.project_id).single(),
        ctx.supabase.from('project_rooms').select('name').eq('project_id', contract.project_id).order('sort_order', { ascending: true }),
        ctx.supabase.from('users').select('name, title').eq('id', ctx.user.id).single(),
        ctx.supabase
          .from('contract_services')
          .select('service_id, custom_price')
          .eq('contract_id', input.id)
          .eq('company_id', input.companyId),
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

      // Lista de serviços agrupados (busca em 2 etapas pra evitar join)
      let servicesText = 'Não especificado';
      const contractSvcs = contractSvcsRes.data ?? [];
      if (contractSvcs.length > 0) {
        const svcIds = contractSvcs.map((r) => r.service_id);
        const { data: svcDetails } = await ctx.supabase
          .from('services')
          .select('id, name, category, default_price')
          .in('id', svcIds);
        const priceMap = new Map(contractSvcs.map((r) => [r.service_id, r.custom_price]));
        const grouped: Record<string, string[]> = {};
        for (const s of svcDetails ?? []) {
          const cat = s.category ?? 'GERAL';
          if (!grouped[cat]) grouped[cat] = [];
          const price = priceMap.get(s.id) ?? s.default_price;
          const priceStr = price != null ? ` — ${formatCurrency(Number(price))}` : '';
          grouped[cat]!.push(`• ${s.name}${priceStr}`);
        }
        servicesText = Object.entries(grouped).map(([cat, items]) => `${cat}:\n${items.join('\n')}`).join('\n\n');
      }

      let expiresAt: string | null = null;
      if (contract.starts_at && contract.duration_months) {
        const start = new Date(contract.starts_at + 'T12:00:00Z');
        start.setMonth(start.getMonth() + Number(contract.duration_months));
        expiresAt = start.toISOString().split('T')[0] as string;
      }

      let content = templateRes.data.content;
      const vars: Record<string, string> = {
        'empresa_nome': company.name ?? '',
        'empresa_cnpj': company.cnpj ?? '',
        'empresa_endereco': formatAddress('address', company as unknown as Record<string, string | null>),
        'empresa_telefone': company.phone ?? '',
        'empresa_email': company.email ?? '',
        'cliente_nome': client.name ?? '',
        'cliente_cpf': client.document ?? '',
        'cliente_email': client.email ?? '',
        'cliente_telefone': client.phone ?? '',
        'cliente_endereco': formatAddress('billing', client as unknown as Record<string, string | null>),
        'projeto_nome': project.name ?? '',
        'projeto_endereco': formatAddress('address', project as unknown as Record<string, string | null>),
        'projeto_comodos': rooms.join(', ') || 'Não especificado',
        'contrato_valor': contract.value ? formatCurrency(Number(contract.value)) : 'A definir',
        'contrato_data': formatDatePtBr(new Date().toISOString()),
        'contrato_cidade': company.address_city ?? project.address_city ?? 'Recife',
        'contrato_servicos': servicesText,
        'contrato_duracao': contract.duration_months ? formatDuration(Number(contract.duration_months)) : 'A definir',
        'contrato_inicio': contract.starts_at ? formatDatePtBr(contract.starts_at) : 'A definir',
        'contrato_vencimento': expiresAt ? formatDatePtBr(expiresAt) : 'A definir',
        'responsavel_nome': user?.name ?? '',
        'responsavel_titulo': user?.title ?? 'Arquiteto(a)',
      };

      for (const [key, val] of Object.entries(vars)) {
        content = content.replace(new RegExp(`\\[${key}\\]`, 'gi'), val);
      }

      const { data, error } = await ctx.supabase
        .from('contracts')
        .update({ content, template_id: input.templateId })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, content, template_id')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao regenerar contrato.' });
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      title: z.string().trim().min(1).optional(),
      content: z.string().optional(),
      status: z.enum(['draft', 'sent', 'signed', 'cancelled', 'on_hold', 'rescinded']).optional(),
      value: z.number().nullable().optional(),
      durationMonths: z.number().int().positive().nullable().optional(),
      startsAt: z.string().nullable().optional(),
      pauseReason: z.string().optional(),
      serviceIds: z
        .array(z.object({
          serviceId: z.string().uuid(),
          customPrice: z.number().optional(),
          customDurationDays: z.number().int().positive().optional(),
        }))
        .optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Buscar status atual antes de atualizar (para detectar transições)
      const { data: current } = await ctx.supabase
        .from('contracts')
        .select('status, project_id, starts_at, duration_months')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      const previousStatus = current?.status;

      // Recalcular expires_at se durationMonths ou startsAt mudarem
      let expiresAtUpdate: { expires_at?: string | null } = {};
      if (input.durationMonths !== undefined || input.startsAt !== undefined) {
        const effectiveStart = input.startsAt !== undefined
          ? input.startsAt
          : (current?.starts_at ?? null);
        const effectiveDuration = input.durationMonths !== undefined
          ? input.durationMonths
          : (current?.duration_months ?? null);

        if (effectiveStart && effectiveDuration && effectiveDuration > 0) {
          const startDate = new Date(effectiveStart + 'T12:00:00');
          const end = new Date(startDate);
          end.setMonth(end.getMonth() + effectiveDuration);
          expiresAtUpdate = { expires_at: end.toISOString().split('T')[0] as string };
        } else {
          expiresAtUpdate = { expires_at: null };
        }
      }

      // Automação: registrar timestamps de transição de status
      const nowIso = new Date().toISOString();
      const todayDate = nowIso.split('T')[0] as string;
      const sentAtUpdate =
        input.status === 'sent' && previousStatus !== 'sent' ? { sent_at: nowIso } : {};
      const signedAtUpdate =
        input.status === 'signed' && previousStatus !== 'signed' ? { signed_at: nowIso } : {};

      // Pausa: setar paused_at e pause_reason ao entrar em on_hold
      const pauseUpdate =
        input.status === 'on_hold' && previousStatus !== 'on_hold'
          ? { paused_at: todayDate, ...(input.pauseReason ? { pause_reason: input.pauseReason } : {}) }
          : {};

      // Retomada: limpar paused_at e pause_reason ao sair de on_hold
      const resumeUpdate =
        previousStatus === 'on_hold' && input.status && input.status !== 'on_hold'
          ? { paused_at: null, pause_reason: null }
          : {};

      const { data, error } = await ctx.supabase
        .from('contracts')
        .update({
          ...(input.title !== undefined && { title: input.title }),
          ...(input.content !== undefined && { content: input.content }),
          ...(input.status !== undefined && { status: input.status }),
          ...(input.value !== undefined && { value: input.value }),
          ...(input.durationMonths !== undefined && { duration_months: input.durationMonths }),
          ...(input.startsAt !== undefined && { starts_at: input.startsAt }),
          ...expiresAtUpdate,
          ...sentAtUpdate,
          ...signedAtUpdate,
          ...pauseUpdate,
          ...resumeUpdate,
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, title, content, status, value, starts_at, expires_at, duration_months')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar.' });

      // Atualizar serviços vinculados: delete + insert
      if (input.serviceIds !== undefined) {
        await ctx.supabase
          .from('contract_services')
          .delete()
          .eq('contract_id', input.id)
          .eq('company_id', input.companyId);

        if (input.serviceIds.length > 0) {
          const rows = input.serviceIds.map((s, i) => ({
            contract_id: input.id,
            service_id: s.serviceId,
            company_id: input.companyId,
            custom_price: s.customPrice ?? null,
            custom_duration_days: s.customDurationDays ?? null,
            sort_order: i,
          }));
          await ctx.supabase.from('contract_services').insert(rows);
        }
      }

      // Automação: contrato assinado → ativar projeto (draft → active)
      if (input.status === 'signed' && previousStatus !== 'signed' && current?.project_id) {
        await ctx.supabase
          .from('projects')
          .update({ status: 'active' })
          .eq('id', current.project_id)
          .eq('company_id', input.companyId)
          .eq('status', 'draft'); // só promove se ainda estiver em draft
      }

      // Automação: contrato pausado → pausar projeto
      if (input.status === 'on_hold' && previousStatus !== 'on_hold' && current?.project_id) {
        await ctx.supabase
          .from('projects')
          .update({ status: 'paused' })
          .eq('id', current.project_id)
          .eq('company_id', input.companyId);
      }

      // Automação: retomada de pausa → reativar projeto
      if (previousStatus === 'on_hold' && input.status === 'signed' && current?.project_id) {
        await ctx.supabase
          .from('projects')
          .update({ status: 'active' })
          .eq('id', current.project_id)
          .eq('company_id', input.companyId);
      }

      return data;
    }),

  rescind: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      generatePenaltyInstallment: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Buscar contrato para calcular multa
      const { data: contract, error: fetchErr } = await ctx.supabase
        .from('contracts')
        .select('id, value, project_id, status')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (fetchErr || !contract) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Contrato não encontrado.' });
      }

      if (!['signed', 'on_hold'].includes(contract.status)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Apenas contratos assinados ou pausados podem ser rescindidos.' });
      }

      const penalty = (contract.value ?? 0) * 0.10;

      // Atualizar status para rescindido
      const { data, error } = await ctx.supabase
        .from('contracts')
        .update({ status: 'rescinded', paused_at: null, pause_reason: null })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, title, status, value')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao rescindir contrato.' });

      // Arquivar projeto
      if (contract.project_id) {
        await ctx.supabase
          .from('projects')
          .update({ status: 'archived' })
          .eq('id', contract.project_id)
          .eq('company_id', input.companyId);
      }

      // Gerar parcela de multa rescisória (10%)
      if (input.generatePenaltyInstallment && penalty > 0) {
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 30);
        const dueDateStr = dueDate.toISOString().split('T')[0] as string;

        // Próximo sort_order
        const { count } = await ctx.supabase
          .from('contract_installments')
          .select('id', { count: 'exact', head: true })
          .eq('contract_id', input.id);

        await ctx.supabase.from('contract_installments').insert({
          contract_id: input.id,
          company_id: input.companyId,
          description: 'Multa rescisória (10%)',
          value: Math.round(penalty * 100) / 100,
          due_date: dueDateStr,
          sort_order: (count ?? 0) + 1,
        });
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
