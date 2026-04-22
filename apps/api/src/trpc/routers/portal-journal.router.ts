import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';
import type { FileVisibility } from '@prumum/db';
import { notifyClientOnNewItem } from '../../services/client-notification.service';

export const portalJournalRouter = router({
  list: authedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        companyId: z.string().uuid(),
        visibility: z.enum(['internal', 'client']).optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('project_journal_entries')
        .select(
          'id, company_id, project_id, title, content, visibility, created_by_user_id, entry_date, created_at, updated_at',
        )
        .eq('company_id', input.companyId)
        .eq('project_id', input.projectId)
        .order('entry_date', { ascending: false });

      if (input.visibility) {
        query = query.eq('visibility', input.visibility);
      }

      const { data, error } = await query;

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  create: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        projectId: z.string().uuid(),
        title: z.string().trim().min(1),
        content: z.string().optional(),
        visibility: z.enum(['internal', 'client']),
        entryDate: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Data local BR (UTC-3) — evita virar dia anterior/seguinte via UTC
      const now = new Date();
      const brOffset = now.getTime() - 3 * 60 * 60 * 1000;
      const today = new Date(brOffset).toISOString().split('T')[0] as string;

      const { data, error } = await ctx.supabase
        .from('project_journal_entries')
        .insert({
          company_id: input.companyId,
          project_id: input.projectId,
          title: input.title,
          content: input.content ?? null,
          visibility: input.visibility as FileVisibility,
          entry_date: input.entryDate ?? today,
          created_by_user_id: ctx.user.id,
        })
        .select(
          'id, company_id, project_id, title, content, visibility, created_by_user_id, entry_date, created_at, updated_at',
        )
        .single();

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar registro. Tente novamente.' });
      }

      // Notificar cliente (fire-and-forget)
      notifyClientOnNewItem({
        companyId: input.companyId,
        projectId: input.projectId,
        sectionLabel: 'Diário',
        itemTitle: input.title,
        visibility: input.visibility,
      }).catch(console.error);

      return data;
    }),

  update: authedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        companyId: z.string().uuid(),
        title: z.string().trim().min(1).optional(),
        content: z.string().nullable().optional(),
        visibility: z.enum(['internal', 'client']).optional(),
        entryDate: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_journal_entries')
        .update({
          ...(input.title !== undefined && { title: input.title }),
          ...(input.content !== undefined && { content: input.content }),
          ...(input.visibility !== undefined && { visibility: input.visibility as FileVisibility }),
          ...(input.entryDate !== undefined && { entry_date: input.entryDate }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select(
          'id, company_id, project_id, title, content, visibility, created_by_user_id, entry_date, created_at, updated_at',
        )
        .single();

      if (error) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar registro. Tente novamente.' });
      }
      return data;
    }),

  delete: authedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        companyId: z.string().uuid(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { error } = await ctx.supabase
        .from('project_journal_entries')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { success: true };
    }),
});
