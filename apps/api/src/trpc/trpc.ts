import { initTRPC, TRPCError } from '@trpc/server';
import superjson from 'superjson';
import type { TrpcContext } from './context';

const t = initTRPC.context<TrpcContext>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

/**
 * Procedure que exige usuário autenticado (qualquer perfil — equipe ou cliente).
 * Use companyProcedure ou clientViewerProcedure para autorização contextual.
 */
export const authedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Autenticação necessária.' });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});
