import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';
import { checkProjectLimit } from '../../services/plan-limits.service';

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

const updateProjectInput = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  name: z.string().trim().min(1).optional(),
  address: addressSchema.optional(),
  status: z.enum(['draft', 'active', 'paused', 'completed', 'archived']).optional(),
  started_at: z.string().nullable().optional(),
  due_at: z.string().nullable().optional(),
});

const SELECT_FIELDS = 'id, name, status, client_id, address_zip, address_street, address_number, address_neighborhood, address_city, address_state, started_at, due_at, created_at';

export const projectsRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('projects')
        .select(SELECT_FIELDS)
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: false });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  get: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('projects')
        .select(SELECT_FIELDS)
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (error || !data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Projeto não encontrado.' });
      return data;
    }),

  create: authedProcedure.input(createProjectInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId);
    await checkProjectLimit(ctx.supabase, input.companyId);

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

  update: authedProcedure.input(updateProjectInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId);

    const patch = {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.status !== undefined && { status: input.status }),
      ...(input.started_at !== undefined && { started_at: input.started_at }),
      ...(input.due_at !== undefined && { due_at: input.due_at }),
      ...(input.address && {
        address_zip: input.address.zip,
        address_street: input.address.street,
        address_number: input.address.number,
        address_neighborhood: input.address.neighborhood,
        address_city: input.address.city,
        address_state: input.address.state,
      }),
    };

    const { data, error } = await ctx.supabase
      .from('projects')
      .update(patch)
      .eq('id', input.id)
      .eq('company_id', input.companyId)
      .select(SELECT_FIELDS)
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),
});
