import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';
import type { DeliveryContentType } from '@prumum/db';

export const portalImageAssetsRouter = router({
  countByItem: authedProcedure
    .input(z.object({ projectId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data: items } = await ctx.supabase
        .from('project_image_items')
        .select('id')
        .eq('project_id', input.projectId)
        .eq('company_id', input.companyId);

      if (!items || items.length === 0) return {};

      const itemIds = items.map((i: { id: string }) => i.id);

      const { data: assets } = await ctx.supabase
        .from('project_image_assets')
        .select('image_item_id')
        .in('image_item_id', itemIds);

      const counts: Record<string, number> = {};
      (assets ?? []).forEach((a: { image_item_id: string }) => {
        counts[a.image_item_id] = (counts[a.image_item_id] ?? 0) + 1;
      });
      return counts;
    }),

  list: authedProcedure
    .input(z.object({ imageItemId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_image_assets')
        .select('id, image_item_id, asset_type, storage_path, external_url, created_at')
        .eq('image_item_id', input.imageItemId)
        .order('created_at', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  create: authedProcedure
    .input(z.object({
      imageItemId: z.string().uuid(),
      companyId: z.string().uuid(),
      assetType: z.enum(['file', 'image', 'pdf', 'spreadsheet', 'link', 'rich_text']),
      storagePath: z.string().optional(),
      externalUrl: z.string().url().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_image_assets')
        .insert({
          image_item_id: input.imageItemId,
          asset_type: input.assetType as DeliveryContentType,
          storage_path: input.storagePath ?? null,
          external_url: input.externalUrl ?? null,
        })
        .select('id, image_item_id, asset_type, storage_path, external_url, created_at')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  getSignedUrl: authedProcedure
    .input(z.object({ storagePath: z.string(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase.storage
        .from('project-files')
        .createSignedUrl(input.storagePath, 3600);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { url: data.signedUrl };
    }),

  delete: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      storagePath: z.string().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      if (input.storagePath) {
        await ctx.supabase.storage.from('project-files').remove([input.storagePath]);
      }

      const { error } = await ctx.supabase
        .from('project_image_assets')
        .delete()
        .eq('id', input.id);

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
