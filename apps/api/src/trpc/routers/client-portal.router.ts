import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { router, authedProcedure } from '../trpc';

/**
 * Portal do cliente externo (client_viewer).
 *
 * Não usa mais JWT custom claim. Os procedures verificam que o usuário
 * autenticado tem `client_access` ativo para o `clientId` informado, e a RLS
 * faz o filtragem fina dos dados retornados.
 */

const clientScopeInput = z.object({ clientId: z.string().uuid() });

async function ensureClientAccess(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  clientId: string,
) {
  const { data, error } = await supabase
    .from('client_access')
    .select('id, status')
    .eq('user_id', userId)
    .eq('client_id', clientId)
    .eq('status', 'active')
    .maybeSingle();

  if (error || !data) {
    throw new TRPCError({
      code: 'FORBIDDEN',
      message: 'Você não tem acesso a este cliente.',
    });
  }
}

export const clientPortalRouter = router({
  /**
   * Lista os clients aos quais o usuário tem client_access ativo.
   * Útil pra "selecionar cliente" caso o user tenha múltiplos vínculos.
   */
  myClients: authedProcedure.query(async ({ ctx }) => {
    const { data, error } = await ctx.supabase
      .from('client_access')
      .select('client:clients(id, name, company_id), company:companies(id, name)')
      .eq('user_id', ctx.user.id)
      .eq('status', 'active');

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),

  /**
   * Detalhes do client + projetos visíveis pra esse client.
   */
  client: authedProcedure.input(clientScopeInput).query(async ({ ctx, input }) => {
    await ensureClientAccess(ctx.supabase, ctx.user.id, input.clientId);

    const [clientRes, projectsRes] = await Promise.all([
      ctx.supabase
        .from('clients')
        .select('id, name, email, phone, status')
        .eq('id', input.clientId)
        .single(),
      ctx.supabase
        .from('projects')
        .select('id, name, status, started_at, due_at')
        .eq('client_id', input.clientId)
        .order('created_at', { ascending: false }),
    ]);

    if (clientRes.error || !clientRes.data) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'Cliente não encontrado.' });
    }

    return {
      client: clientRes.data,
      projects: projectsRes.data ?? [],
    };
  }),

  /**
   * Etapas de um projeto específico (RLS garante que pertence ao client).
   */
  projectStages: authedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from('project_stages')
        .select('id, name, order_index, status, due_at, completed_at')
        .eq('project_id', input.projectId)
        .order('order_index', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  /**
   * Arquivos compartilhados do projeto (RLS já filtra visibility=client).
   */
  projectFiles: authedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase
        .from('project_files')
        .select('id, label, bucket_path, created_at')
        .eq('project_id', input.projectId)
        .order('created_at', { ascending: false });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),
});
