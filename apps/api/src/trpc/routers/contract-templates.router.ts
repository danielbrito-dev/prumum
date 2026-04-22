import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

export const contractTemplatesRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Templates da empresa
      const { data: companyTpls, error: e1 } = await ctx.supabase
        .from('contract_templates')
        .select('id, name, content, is_default, status, company_id, forked_from_id, created_at, updated_at')
        .eq('company_id', input.companyId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      // Templates do sistema (company_id IS NULL)
      const { data: systemTpls, error: e2 } = await ctx.supabase
        .from('contract_templates')
        .select('id, name, content, is_default, status, company_id, forked_from_id, created_at, updated_at')
        .is('company_id', null)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (e1) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: e1.message });
      if (e2) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: e2.message });

      // Esconder templates do sistema que a empresa já forkou
      const forkedIds = new Set((companyTpls ?? []).map((t) => t.forked_from_id).filter(Boolean));
      const visibleSystemTpls = (systemTpls ?? []).filter((t) => !forkedIds.has(t.id));

      // Sistema primeiro, depois da empresa
      return [...visibleSystemTpls, ...(companyTpls ?? [])];
    }),

  get: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('contract_templates')
        .select('*')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();
      if (error || !data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Template não encontrado.' });
      return data;
    }),

  create: authedProcedure
    .input(z.object({
      companyId: z.string().uuid(),
      name: z.string().trim().min(1),
      content: z.string().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('contract_templates')
        .insert({ company_id: input.companyId, name: input.name, content: input.content })
        .select('id, name, content, is_default, status, created_at')
        .single();
      if (error) {
        if (error.code === '23505' || error.message.includes('unique') || error.message.includes('duplicate')) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Já existe um template com esse nome.' });
        }
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar template.' });
      }
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      name: z.string().trim().min(1).optional(),
      content: z.string().optional(),
      isDefault: z.boolean().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Se marcando como padrão, desmarcar os outros
      if (input.isDefault) {
        await ctx.supabase
          .from('contract_templates')
          .update({ is_default: false })
          .eq('company_id', input.companyId)
          .eq('is_default', true);
      }

      const { data, error } = await ctx.supabase
        .from('contract_templates')
        .update({
          ...(input.name !== undefined && { name: input.name }),
          ...(input.content !== undefined && { content: input.content }),
          ...(input.isDefault !== undefined && { is_default: input.isDefault }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, name, content, is_default, status')
        .single();
      if (error) {
        if (error.code === '23505' || error.message.includes('unique') || error.message.includes('duplicate')) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Já existe um template com esse nome.' });
        }
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar.' });
      }
      return data;
    }),

  archive: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { error } = await ctx.supabase
        .from('contract_templates')
        .update({ status: 'archived' })
        .eq('id', input.id)
        .eq('company_id', input.companyId);
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),

  // Toggle favorito (marca/desmarca como padrão)
  toggleDefault: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data: current } = await ctx.supabase
        .from('contract_templates')
        .select('is_default')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (!current) throw new TRPCError({ code: 'NOT_FOUND', message: 'Template não encontrado.' });

      const newValue = !current.is_default;

      // Se marcando como padrão, desmarca os outros
      if (newValue) {
        await ctx.supabase
          .from('contract_templates')
          .update({ is_default: false })
          .eq('company_id', input.companyId)
          .eq('is_default', true);
      }

      const { data, error } = await ctx.supabase
        .from('contract_templates')
        .update({ is_default: newValue })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, is_default')
        .single();
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  // Fork: empresa cria cópia editável de um template do sistema
  forkFromSystem: authedProcedure
    .input(z.object({ systemTemplateId: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data: system } = await ctx.supabase
        .from('contract_templates')
        .select('id, name, content, company_id')
        .eq('id', input.systemTemplateId)
        .is('company_id', null)
        .single();

      if (!system) throw new TRPCError({ code: 'NOT_FOUND', message: 'Template do sistema não encontrado.' });

      const { data, error } = await ctx.supabase
        .from('contract_templates')
        .insert({
          company_id: input.companyId,
          name: system.name,
          content: system.content,
          forked_from_id: system.id,
        })
        .select('id, name, content, is_default, status, company_id, forked_from_id, created_at')
        .single();

      if (error) {
        if (error.code === '23505' || error.message.includes('unique')) {
          throw new TRPCError({ code: 'CONFLICT', message: 'Já existe um template com esse nome.' });
        }
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao personalizar template.' });
      }
      return data;
    }),
});
