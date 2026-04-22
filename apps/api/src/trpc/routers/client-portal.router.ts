import { TRPCError } from '@trpc/server';
import { z } from 'zod';
import { router, authedProcedure } from '../trpc';
import { createServiceSupabase } from '../../supabase';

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

async function ensureProjectAccess(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabase: any,
  userId: string,
  projectId: string,
) {
  const { data: accesses } = await supabase
    .from('client_access')
    .select('client_id')
    .eq('user_id', userId)
    .eq('status', 'active');

  if (!accesses || accesses.length === 0) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Sem acesso.' });
  }

  const clientIds = accesses.map((a: { client_id: string }) => a.client_id);

  const { data: project } = await supabase
    .from('projects')
    .select('id, client_id')
    .eq('id', projectId)
    .in('client_id', clientIds)
    .single();

  if (!project) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Sem acesso a este projeto.' });
  }

  return project;
}

export const clientPortalRouter = router({
  /**
   * Lista os clients aos quais o usuário tem client_access ativo.
   * Útil pra "selecionar cliente" caso o user tenha múltiplos vínculos.
   */
  myClients: authedProcedure.query(async ({ ctx }) => {
    // Query sem joins pra evitar problemas com tipos manuais sem Relationships
    const { data: accesses, error } = await ctx.supabase
      .from('client_access')
      .select('id, client_id, company_id, status')
      .eq('user_id', ctx.user.id)
      .eq('status', 'active');

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    if (!accesses || accesses.length === 0) return [];

    const clientIds = [...new Set(accesses.map((a) => a.client_id))];
    const companyIds = [...new Set(accesses.map((a) => a.company_id))];

    const [clientsRes, companiesRes] = await Promise.all([
      ctx.supabase.from('clients').select('id, name, company_id').in('id', clientIds),
      ctx.supabase.from('companies').select('id, name').in('id', companyIds),
    ]);

    const clientsMap = Object.fromEntries((clientsRes.data ?? []).map((c) => [c.id, c]));
    const companiesMap = Object.fromEntries((companiesRes.data ?? []).map((c) => [c.id, c]));

    return accesses.map((a) => ({
      client: clientsMap[a.client_id] ?? { id: a.client_id, name: 'Cliente', company_id: a.company_id },
      company: companiesMap[a.company_id] ?? { id: a.company_id, name: 'Empresa' },
    }));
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
        .select('id, name, order_index, status, due_at, completed_at, approval_status, approval_deadline, approved_at')
        .eq('project_id', input.projectId)
        .order('order_index', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),

  /**
   * Lista fases do projeto (versão cliente) — igual a `projectStages`, mas
   * valida acesso via client_access antes de responder. RLS garante que só as
   * fases do próprio projeto apareçam.
   */
  listStages: authedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);

      const { data, error } = await ctx.supabase
        .from('project_stages')
        .select('id, project_id, name, order_index, status, due_at, completed_at, approval_status, approval_deadline, approved_at')
        .eq('project_id', input.projectId)
        .order('order_index', { ascending: true });

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data ?? [];
    }),

  /**
   * Cliente aprova uma fase. Marca approval_status='approved', status='done'.
   * RLS do cliente permite apenas SELECT em project_stages, então usamos
   * service role depois de validar acesso por client_access.
   */
  approveStage: authedProcedure
    .input(z.object({ stageId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      // Lê stage via contexto do usuário — RLS garante que só retorna se o
      // cliente tem acesso ao projeto dessa fase.
      const { data: stage, error: readError } = await ctx.supabase
        .from('project_stages')
        .select('id, project_id')
        .eq('id', input.stageId)
        .maybeSingle();

      if (readError) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: readError.message });
      if (!stage) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Fase não encontrada ou sem acesso.' });
      }

      // Valida via client_access (defesa em profundidade além da RLS).
      await ensureProjectAccess(ctx.supabase, ctx.user.id, stage.project_id);

      const service = createServiceSupabase();
      const now = new Date().toISOString();

      const { data, error } = await service
        .from('project_stages')
        .update({
          approval_status: 'approved',
          approved_at: now,
          approved_by_user_id: ctx.user.id,
          status: 'done',
          completed_at: now,
        })
        .eq('id', input.stageId)
        .select('id, project_id, name, order_index, status, due_at, completed_at, approval_status, approval_deadline, approved_at, approved_by_user_id')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao aprovar fase.' });
      return data;
    }),

  /**
   * Cliente solicita revisão de uma fase. Marca approval_status='revision_requested'.
   * Notas opcionais (ainda não persistidas em tabela dedicada — TODO).
   */
  requestStageRevision: authedProcedure
    .input(z.object({
      stageId: z.string().uuid(),
      notes: z.string().trim().max(1000).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const { data: stage, error: readError } = await ctx.supabase
        .from('project_stages')
        .select('id, project_id')
        .eq('id', input.stageId)
        .maybeSingle();

      if (readError) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: readError.message });
      if (!stage) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Fase não encontrada ou sem acesso.' });
      }

      await ensureProjectAccess(ctx.supabase, ctx.user.id, stage.project_id);

      const service = createServiceSupabase();
      const { data, error } = await service
        .from('project_stages')
        .update({ approval_status: 'revision_requested' })
        .eq('id', input.stageId)
        .select('id, project_id, name, order_index, status, due_at, completed_at, approval_status, approval_deadline, approved_at, approved_by_user_id')
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao solicitar revisão.' });
      // TODO: persistir `input.notes` num campo dedicado quando a coluna existir.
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

  clientDeliveries: authedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
      const { data } = await ctx.supabase
        .from('project_delivery_items')
        .select('id, title, description, category, content_type, created_at')
        .eq('project_id', input.projectId)
        .eq('visibility', 'client')
        .eq('section_type', 'deliveries')
        .order('created_at', { ascending: false });
      return data ?? [];
    }),

  clientImages: authedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
      const { data } = await ctx.supabase
        .from('project_image_items')
        .select('id, title, description, category, content_type, created_at')
        .eq('project_id', input.projectId)
        .eq('visibility', 'client')
        .order('created_at', { ascending: false });
      return data ?? [];
    }),

  clientShopping: authedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
      const { data } = await ctx.supabase
        .from('project_shopping_items')
        .select('id, title, description, category, content_type, created_at')
        .eq('project_id', input.projectId)
        .eq('visibility', 'client')
        .order('created_at', { ascending: false });
      return data ?? [];
    }),

  clientJournal: authedProcedure
    .input(z.object({ projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
      const { data } = await ctx.supabase
        .from('project_journal_entries')
        .select('id, title, content, entry_date, created_at')
        .eq('project_id', input.projectId)
        .eq('visibility', 'client')
        .order('entry_date', { ascending: false });
      return data ?? [];
    }),

  clientGuide: authedProcedure
    .input(z.object({
      projectId: z.string().uuid(),
      guideType: z.enum(['client_manual', 'construction_manual']),
    }))
    .query(async ({ ctx, input }) => {
      await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
      const { data } = await ctx.supabase
        .from('project_client_guides')
        .select('id, title, content, guide_type, created_at, updated_at')
        .eq('project_id', input.projectId)
        .eq('guide_type', input.guideType)
        .eq('visibility', 'client')
        .maybeSingle();
      return data;
    }),

  clientDeliveryAssets: authedProcedure
    .input(z.object({ deliveryItemId: z.string().uuid(), projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
      const { data } = await ctx.supabase
        .from('project_delivery_assets')
        .select('id, asset_type, storage_path, external_url, created_at')
        .eq('delivery_item_id', input.deliveryItemId)
        .order('created_at', { ascending: true });
      return data ?? [];
    }),

  clientImageAssets: authedProcedure
    .input(z.object({ imageItemId: z.string().uuid(), projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
      const { data } = await ctx.supabase
        .from('project_image_assets')
        .select('id, asset_type, storage_path, external_url, created_at')
        .eq('image_item_id', input.imageItemId)
        .order('created_at', { ascending: true });
      return data ?? [];
    }),

  clientShoppingAssets: authedProcedure
    .input(z.object({ shoppingItemId: z.string().uuid(), projectId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
      const { data } = await ctx.supabase
        .from('project_shopping_assets')
        .select('id, asset_type, storage_path, external_url, created_at')
        .eq('shopping_item_id', input.shoppingItemId)
        .order('created_at', { ascending: true });
      return data ?? [];
    }),

  clientSignedUrl: authedProcedure
    .input(z.object({ storagePath: z.string() }))
    .query(async ({ ctx, input }) => {
      const { data, error } = await ctx.supabase.storage
        .from('project-files')
        .createSignedUrl(input.storagePath, 3600);
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { url: data.signedUrl };
    }),
});
