import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

const addressSchema = z.object({
  zip: z.string().trim().min(8, 'CEP inválido.'),
  street: z.string().trim().min(1, 'Informe a rua.'),
  number: z.string().trim().min(1, 'Informe o número.'),
  neighborhood: z.string().trim().min(1, 'Informe o bairro.'),
  city: z.string().trim().min(1, 'Informe a cidade.'),
  state: z.string().trim().length(2, 'UF inválida.'),
});

const createProjectInput = z.object({
  companyId: z.string().uuid(),
  clientId: z.string().uuid(),
  name: z.string().trim().min(1),
  address: addressSchema,
});

export const projectsRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('projects')
        .select('id, name, status, client_id, address_zip, address_street, address_number, address_neighborhood, address_city, address_state, started_at, due_at, created_at')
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
        address_zip: input.address.zip,
        address_street: input.address.street,
        address_number: input.address.number,
        address_neighborhood: input.address.neighborhood,
        address_city: input.address.city,
        address_state: input.address.state,
      })
      .select('id, name, status, client_id, created_at')
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),
});
