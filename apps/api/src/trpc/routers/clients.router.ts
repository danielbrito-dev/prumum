import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

const createClientInput = z.object({
  companyId: z.string().uuid(),
  name: z.string().trim().min(1),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().trim().optional(),
  document: z.string().trim().optional(),
});

export const clientsRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('clients')
        .select('id, name, email, phone, status, created_at')
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: false });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  create: authedProcedure.input(createClientInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId);

    const { data, error } = await ctx.supabase
      .from('clients')
      .insert({
        company_id: input.companyId,
        name: input.name,
        email: input.email || null,
        phone: input.phone || null,
        document: input.document || null,
      })
      .select('id, name, email, phone, status, created_at')
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),
});
