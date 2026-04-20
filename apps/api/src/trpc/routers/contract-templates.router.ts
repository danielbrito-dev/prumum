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
        .select('id, name, content, is_default, status, company_id, created_at, updated_at')
        .eq('company_id', input.companyId)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      // Templates do sistema (company_id IS NULL)
      const { data: systemTpls, error: e2 } = await ctx.supabase
        .from('contract_templates')
        .select('id, name, content, is_default, status, company_id, created_at, updated_at')
        .is('company_id', null)
        .eq('status', 'active')
        .order('created_at', { ascending: false });

      if (e1) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: e1.message });
      if (e2) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: e2.message });

      // Sistema primeiro, depois da empresa
      return [...(systemTpls ?? []), ...(companyTpls ?? [])];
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
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar template.' });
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
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar.' });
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
});
