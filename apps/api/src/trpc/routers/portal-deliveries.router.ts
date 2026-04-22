import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';
import type { DeliveryContentType, FileVisibility, PortalSectionType } from '@prumum/db';
import { notifyClientOnNewItem } from '../../services/client-notification.service';

export const portalDeliveriesRouter = router({
  /** Categorias distintas já usadas na company (para autocomplete). */
  listCategories: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_delivery_items')
        .select('category')
        .eq('company_id', input.companyId)
        .not('category', 'is', null)
        .order('category', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      // Distinct client-side (supabase doesn't have SELECT DISTINCT easily)
      const unique = [...new Set(
        (data ?? [])
          .map((d: { category: string | null }) => d.category)
          .filter((c): c is string => Boolean(c))
      )];

      return unique;
    }),

  list: authedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        companyId: z.string().uuid(),
        visibility: z.enum(['internal', 'client']).optional(),
        sectionType: z
          .enum(['deliveries', 'journal', 'images', 'shopping_list', 'client_manual', 'construction_manual'])
          .optional(),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('project_delivery_items')
        .select(
          'id, company_id, project_id, section_type, category, title, description, content_type, visibility, created_by_user_id, published_at, stage_id, service_id, created_at, updated_at',
        )
        .eq('company_id', input.companyId)
        .eq('project_id', input.projectId)
        .order('created_at', { ascending: false });

      if (input.sectionType) {
        query = query.eq('section_type', input.sectionType);
      }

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
        description: z.string().optional(),
        category: z.string().optional(),
        contentType: z.enum(['file', 'image', 'pdf', 'spreadsheet', 'link', 'rich_text']),
        visibility: z.enum(['internal', 'client']),
        sectionType: z
          .enum([
            'deliveries',
            'journal',
            'images',
            'shopping_list',
            'client_manual',
            'construction_manual',
          ])
          .optional(),
        stageId: z.string().uuid().nullable().optional(),
        serviceId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_delivery_items')
        .insert({
          company_id: input.companyId,
          project_id: input.projectId,
          title: input.title,
          description: input.description ?? null,
          category: input.category?.toUpperCase() ?? null,
          content_type: input.contentType as DeliveryContentType,
          visibility: input.visibility as FileVisibility,
          section_type: (input.sectionType ?? 'deliveries') as PortalSectionType,
          created_by_user_id: ctx.user.id,
          stage_id: input.stageId ?? null,
          service_id: input.serviceId ?? null,
        })
        .select(
          'id, company_id, project_id, section_type, category, title, description, content_type, visibility, created_by_user_id, published_at, stage_id, service_id, created_at, updated_at',
        )
        .single();

      if (error) {
        const msg = error.message ?? '';
        const code = error.code ?? '';
        if (msg.includes('unique') || msg.includes('duplicate') || code === '23505') {
          throw new TRPCError({ code: 'CONFLICT', message: 'Já existe uma entrega com esse título neste projeto.' });
        }
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar entrega. Tente novamente.' });
      }

      // Notificar cliente (fire-and-forget)
      notifyClientOnNewItem({
        companyId: input.companyId,
        projectId: input.projectId,
        sectionLabel: 'Entregas',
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
        description: z.string().nullable().optional(),
        category: z.string().nullable().optional(),
        contentType: z.enum(['file', 'image', 'pdf', 'spreadsheet', 'link', 'rich_text']).optional(),
        visibility: z.enum(['internal', 'client']).optional(),
        published_at: z.string().nullable().optional(),
        stageId: z.string().uuid().nullable().optional(),
        serviceId: z.string().uuid().nullable().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_delivery_items')
        .update({
          ...(input.title !== undefined && { title: input.title }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.category !== undefined && { category: input.category?.toUpperCase() ?? null }),
          ...(input.contentType !== undefined && { content_type: input.contentType as DeliveryContentType }),
          ...(input.visibility !== undefined && { visibility: input.visibility as FileVisibility }),
          ...(input.published_at !== undefined && { published_at: input.published_at }),
          ...(input.stageId !== undefined && { stage_id: input.stageId }),
          ...(input.serviceId !== undefined && { service_id: input.serviceId }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select(
          'id, company_id, project_id, section_type, category, title, description, content_type, visibility, created_by_user_id, published_at, stage_id, service_id, created_at, updated_at',
        )
        .single();

      if (error) {
        const msg = error.message ?? '';
        const code = error.code ?? '';
        if (msg.includes('unique') || msg.includes('duplicate') || code === '23505') {
          throw new TRPCError({ code: 'CONFLICT', message: 'Já existe uma entrega com esse título neste projeto.' });
        }
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar entrega. Tente novamente.' });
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

      // Buscar assets com storage_path pra limpar do Storage antes do cascade
      const { data: assets } = await ctx.supabase
        .from('project_delivery_assets')
        .select('storage_path')
        .eq('delivery_item_id', input.id);

      const storagePaths = (assets ?? [])
        .map((a: { storage_path: string | null }) => a.storage_path)
        .filter((p): p is string => Boolean(p));

      if (storagePaths.length > 0) {
        await ctx.supabase.storage.from('project-files').remove(storagePaths);
      }

      // Delete do item — cascade remove os assets do banco
      const { error } = await ctx.supabase
        .from('project_delivery_items')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { success: true };
    }),
});
