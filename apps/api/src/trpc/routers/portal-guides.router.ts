import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';
import type { FileVisibility, GuideType } from '@prumum/db';

export const portalGuidesRouter = router({
  get: authedProcedure
    .input(
      z.object({
        projectId: z.string().uuid(),
        companyId: z.string().uuid(),
        guideType: z.enum(['client_manual', 'construction_manual']),
      }),
    )
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_client_guides')
        .select(
          'id, company_id, project_id, guide_type, title, content, visibility, created_by_user_id, created_at, updated_at',
        )
        .eq('company_id', input.companyId)
        .eq('project_id', input.projectId)
        .eq('guide_type', input.guideType)
        .maybeSingle();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data ?? null;
    }),

  upsert: authedProcedure
    .input(
      z.object({
        companyId: z.string().uuid(),
        projectId: z.string().uuid(),
        guideType: z.enum(['client_manual', 'construction_manual']),
        title: z.string().trim().min(1),
        content: z.string().optional(),
        visibility: z.enum(['internal', 'client']).optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('project_client_guides')
        .upsert(
          {
            company_id: input.companyId,
            project_id: input.projectId,
            guide_type: input.guideType as GuideType,
            title: input.title,
            content: input.content ?? null,
            visibility: (input.visibility ?? 'internal') as FileVisibility,
            created_by_user_id: ctx.user.id,
          },
          { onConflict: 'project_id,guide_type' },
        )
        .select(
          'id, company_id, project_id, guide_type, title, content, visibility, created_by_user_id, created_at, updated_at',
        )
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),
});
