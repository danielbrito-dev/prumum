import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

const createProjectInput = z.object({
  companyId: z.string().uuid(),
  clientId: z.string().uuid(),
  name: z.string().trim().min(1),
  address: z.string().trim().min(1, 'Informe o endereço da obra.'),
});

export const projectsRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('projects')
        .select('id, name, status, client_id, address, started_at, due_at, created_at')
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: false });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  create: authedProcedure.input(createProjectInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId);

    const { data, error } = await ctx.supabase
      .from('projects')
      .insert({
        company_id: input.companyId,
        client_id: input.clientId,
        name: input.name,
        address: input.address,
      })
      .select('id, name, status, client_id, address, created_at')
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),
});
