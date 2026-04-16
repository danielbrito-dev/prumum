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

const createClientInput = z.object({
  companyId: z.string().uuid(),
  name: z.string().trim().min(2, 'Informe o nome completo.'),
  email: z.string().trim().email('E-mail inválido.'),
  document: z.string().trim().min(11, 'Informe o CPF.'),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida.'),
  billing: addressSchema,
  phone: z.string().trim().optional(),
});

export const clientsRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('clients')
        .select('id, name, email, phone, document, birthday, billing_zip, billing_street, billing_number, billing_neighborhood, billing_city, billing_state, status, created_at')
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
        email: input.email,
        document: input.document,
        birthday: input.birthday,
        billing_zip: input.billing.zip,
        billing_street: input.billing.street,
        billing_number: input.billing.number,
        billing_neighborhood: input.billing.neighborhood,
        billing_city: input.billing.city,
        billing_state: input.billing.state,
        phone: input.phone || null,
      })
      .select('id, name, email, status, created_at')
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),
});
