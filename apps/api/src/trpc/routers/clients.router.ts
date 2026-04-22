import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';
import { checkClientLimit } from '../../services/plan-limits.service';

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

const updateClientInput = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  name: z.string().trim().min(2).optional(),
  email: z.string().trim().email().optional(),
  document: z.string().trim().min(11).optional(),
  birthday: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  billing: addressSchema.optional(),
  phone: z.string().trim().nullable().optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

const SELECT_FIELDS = 'id, name, email, phone, document, birthday, billing_zip, billing_street, billing_number, billing_neighborhood, billing_city, billing_state, status, created_at';

export const clientsRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('clients')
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
        .from('clients')
        .select(SELECT_FIELDS)
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (error || !data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Cliente não encontrado.' });
      return data;
    }),

  create: authedProcedure.input(createClientInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId);
    await checkClientLimit(ctx.supabase, input.companyId);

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

  update: authedProcedure.input(updateClientInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId);

    const { data, error } = await ctx.supabase
      .from('clients')
      .update({
        ...(input.name !== undefined && { name: input.name }),
        ...(input.email !== undefined && { email: input.email }),
        ...(input.document !== undefined && { document: input.document }),
        ...(input.birthday !== undefined && { birthday: input.birthday }),
        ...(input.phone !== undefined && { phone: input.phone }),
        ...(input.status !== undefined && { status: input.status }),
        ...(input.billing && {
          billing_zip: input.billing.zip,
          billing_street: input.billing.street,
          billing_number: input.billing.number,
          billing_neighborhood: input.billing.neighborhood,
          billing_city: input.billing.city,
          billing_state: input.billing.state,
        }),
      })
      .eq('id', input.id)
      .eq('company_id', input.companyId)
      .select(SELECT_FIELDS)
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),

  listAccess: authedProcedure
    .input(z.object({ clientId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Client accesses (sem join — tipos manuais não suportam Relationships)
      const { data: rawAccesses } = await ctx.supabase
        .from('client_access')
        .select('id, user_id, label, status, created_at')
        .eq('client_id', input.clientId)
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: false });

      // Buscar dados dos users separado
      const userIds = [...new Set((rawAccesses ?? []).map((a) => a.user_id))];
      let usersMap: Record<string, { id: string; name: string; email: string }> = {};
      if (userIds.length > 0) {
        const { data: users } = await ctx.supabase
          .from('users')
          .select('id, name, email')
          .in('id', userIds);
        usersMap = Object.fromEntries((users ?? []).map((u) => [u.id, u]));
      }

      const accesses = (rawAccesses ?? []).map((a) => ({
        id: a.id,
        label: a.label,
        status: a.status,
        created_at: a.created_at,
        user: usersMap[a.user_id] ?? null,
      }));

      // Pending/recent invites for this client
      const { data: invites } = await ctx.supabase
        .from('invites')
        .select('id, email, label, status, created_at, expires_at')
        .eq('company_id', input.companyId)
        .eq('client_id', input.clientId)
        .eq('kind', 'client')
        .order('created_at', { ascending: false });

      return {
        accesses,
        invites: invites ?? [],
      };
    }),
});
