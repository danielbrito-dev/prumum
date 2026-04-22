import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';
import type { DeliveryContentType } from '@prumum/db';

export const portalDeliveryAssetsRouter = router({
  /** Contagem de assets agrupada por delivery_item_id (pra mostrar no listar). */
  countByDelivery: authedProcedure
    .input(z.object({ projectId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Busca todos os assets dos delivery items deste projeto
      const { data: items } = await ctx.supabase
        .from('project_delivery_items')
        .select('id')
        .eq('project_id', input.projectId)
        .eq('company_id', input.companyId);

      if (!items || items.length === 0) return {};

      const itemIds = items.map((i: { id: string }) => i.id);

      const { data: assets } = await ctx.supabase
        .from('project_delivery_assets')
        .select('delivery_item_id')
        .in('delivery_item_id', itemIds);

      // Agrupar contagem
      const counts: Record<string, number> = {};
      (assets ?? []).forEach((a: { delivery_item_id: string }) => {
        counts[a.delivery_item_id] = (counts[a.delivery_item_id] ?? 0) + 1;
      });

      return counts;
    }),

  /** Lista assets de um delivery item. */
  list: authedProcedure
    .input(z.object({ deliveryItemId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_delivery_assets')
        .select('id, delivery_item_id, asset_type, storage_path, external_url, text_content, created_at')
        .eq('delivery_item_id', input.deliveryItemId)
        .order('created_at', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  /** Registra um asset após upload no Storage (ou link/texto). */
  create: authedProcedure
    .input(z.object({
      deliveryItemId: z.string().uuid(),
      companyId: z.string().uuid(),
      assetType: z.enum(['file', 'image', 'pdf', 'spreadsheet', 'link', 'rich_text']),
      storagePath: z.string().optional(),
      externalUrl: z.string().url().optional(),
      textContent: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_delivery_assets')
        .insert({
          delivery_item_id: input.deliveryItemId,
          asset_type: input.assetType as DeliveryContentType,
          storage_path: input.storagePath ?? null,
          external_url: input.externalUrl ?? null,
          text_content: input.textContent ?? null,
        })
        .select('id, delivery_item_id, asset_type, storage_path, external_url, text_content, created_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  /** Gera uma signed URL temporária (1h) pra download seguro de um arquivo. */
  getSignedUrl: authedProcedure
    .input(z.object({ storagePath: z.string(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase.storage
        .from('project-files')
        .createSignedUrl(input.storagePath, 3600); // 1 hora

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { url: data.signedUrl };
    }),

  /** Remove um asset (e o arquivo do Storage se existir). */
  delete: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      storagePath: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Remove arquivo do Storage se tiver path
      if (input.storagePath) {
        await ctx.supabase.storage.from('project-files').remove([input.storagePath]);
      }

      const { error } = await ctx.supabase
        .from('project_delivery_assets')
        .delete()
        .eq('id', input.id);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
