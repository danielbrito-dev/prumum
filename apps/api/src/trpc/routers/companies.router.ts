import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

const updateCompanyInput = z.object({
  companyId: z.string().uuid(),
  name: z.string().trim().min(2).optional(),
  cnpj: z.string().trim().nullable().optional(),
  phone: z.string().trim().nullable().optional(),
  email: z.string().email().nullable().optional(),
  website: z.string().nullable().optional(),
  logoUrl: z.string().nullable().optional(),
  addressZip: z.string().nullable().optional(),
  addressStreet: z.string().nullable().optional(),
  addressNumber: z.string().nullable().optional(),
  addressNeighborhood: z.string().nullable().optional(),
  addressCity: z.string().nullable().optional(),
  addressState: z.string().nullable().optional(),
  notifyClientOnNewItem: z.boolean().optional(),
  defaultProjectDurationDays: z.number().int().positive().nullable().optional(),
});

export const companiesRouter = router({
  /**
   * Lista todas as companies onde o usuário tem membership ativo.
   * RLS já filtra automaticamente.
   */
  listMine: authedProcedure.query(async ({ ctx }) => {
    const { data, error } = await ctx.supabase
      .from('companies')
      .select('id, name, slug, status, plan, created_at')
      .order('created_at', { ascending: false });

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),

  /**
   * Detalhes de uma company específica.
   */
  get: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from('companies')
        .select('id, name, slug, cnpj, phone, email, website, logo_url, address_zip, address_street, address_number, address_neighborhood, address_city, address_state, is_ambassador, ambassador_coupon_id, notify_client_on_new_item, default_project_duration_days, status, plan, created_at, updated_at')
        .eq('id', input.companyId)
        .single();

      if (error || !data) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Empresa não encontrada.' });
      }
      return data;
    }),

  /**
   * Atualiza dados básicos da company. Apenas owner.
   */
  update: authedProcedure.input(updateCompanyInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId, ['owner']);

    const patch: {
      name?: string;
      cnpj?: string | null;
      phone?: string | null;
      email?: string | null;
      website?: string | null;
      logo_url?: string | null;
      address_zip?: string | null;
      address_street?: string | null;
      address_number?: string | null;
      address_neighborhood?: string | null;
      address_city?: string | null;
      address_state?: string | null;
      notify_client_on_new_item?: boolean;
      default_project_duration_days?: number | null;
    } = {};
    if (input.name !== undefined) patch.name = input.name;
    if (input.cnpj !== undefined) patch.cnpj = input.cnpj;
    if (input.phone !== undefined) patch.phone = input.phone;
    if (input.email !== undefined) patch.email = input.email;
    if (input.website !== undefined) patch.website = input.website;
    if (input.logoUrl !== undefined) patch.logo_url = input.logoUrl;
    if (input.addressZip !== undefined) patch.address_zip = input.addressZip;
    if (input.addressStreet !== undefined) patch.address_street = input.addressStreet;
    if (input.addressNumber !== undefined) patch.address_number = input.addressNumber;
    if (input.addressNeighborhood !== undefined) patch.address_neighborhood = input.addressNeighborhood;
    if (input.addressCity !== undefined) patch.address_city = input.addressCity;
    if (input.addressState !== undefined) patch.address_state = input.addressState;
    if (input.notifyClientOnNewItem !== undefined) patch.notify_client_on_new_item = input.notifyClientOnNewItem;
    if (input.defaultProjectDurationDays !== undefined) patch.default_project_duration_days = input.defaultProjectDurationDays;

    const { data, error } = await ctx.supabase
      .from('companies')
      .update(patch)
      .eq('id', input.companyId)
      .select('id, name, slug, cnpj, phone, email, website, logo_url, address_zip, address_street, address_number, address_neighborhood, address_city, address_state, notify_client_on_new_item, default_project_duration_days, status, plan')
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),
});
