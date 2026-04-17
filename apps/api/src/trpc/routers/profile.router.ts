import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';

export const profileRouter = router({
  /** Get current user's full profile */
  get: authedProcedure.query(async ({ ctx }) => {
    const { data, error } = await ctx.supabase
      .from('users')
      .select('id, name, email, avatar_url, phone, birthday, bio, title, address_zip, address_street, address_number, address_neighborhood, address_city, address_state, created_at')
      .eq('id', ctx.user.id)
      .single();

    if (error || !data) throw new TRPCError({ code: 'NOT_FOUND', message: 'Perfil não encontrado.' });
    return data;
  }),

  /** Update profile fields */
  update: authedProcedure
    .input(z.object({
      name: z.string().trim().min(2).optional(),
      phone: z.string().nullable().optional(),
      birthday: z.string().nullable().optional(),
      bio: z.string().nullable().optional(),
      title: z.string().nullable().optional(),
      avatarUrl: z.string().nullable().optional(),
      addressZip: z.string().nullable().optional(),
      addressStreet: z.string().nullable().optional(),
      addressNumber: z.string().nullable().optional(),
      addressNeighborhood: z.string().nullable().optional(),
      addressCity: z.string().nullable().optional(),
      addressState: z.string().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from('users')
        .update({
          ...(input.name !== undefined && { name: input.name }),
          ...(input.phone !== undefined && { phone: input.phone }),
          ...(input.birthday !== undefined && { birthday: input.birthday }),
          ...(input.bio !== undefined && { bio: input.bio }),
          ...(input.title !== undefined && { title: input.title }),
          ...(input.avatarUrl !== undefined && { avatar_url: input.avatarUrl }),
          ...(input.addressZip !== undefined && { address_zip: input.addressZip }),
          ...(input.addressStreet !== undefined && { address_street: input.addressStreet }),
          ...(input.addressNumber !== undefined && { address_number: input.addressNumber }),
          ...(input.addressNeighborhood !== undefined && { address_neighborhood: input.addressNeighborhood }),
          ...(input.addressCity !== undefined && { address_city: input.addressCity }),
          ...(input.addressState !== undefined && { address_state: input.addressState }),
        })
        .eq('id', ctx.user.id)
        .select('id, name, email, avatar_url, phone, birthday, bio, title, address_zip, address_street, address_number, address_neighborhood, address_city, address_state')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar perfil.' });
      return data;
    }),
});
