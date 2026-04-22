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

const projectTypeSchema = z.enum([
  'interiors',
  'construction',
  'reform',
  'consulting',
  'landscaping',
  'other',
]);

const projectPrioritySchema = z.enum(['low', 'medium', 'high', 'urgent']);

const createProjectInput = z.object({
  companyId: z.string().uuid(),
  clientId: z.string().uuid(),
  name: z.string().trim().min(1),
  address: addressSchema,
  projectType: projectTypeSchema.optional(),
  priority: projectPrioritySchema.optional(),
  constructionStartsAt: z.string().nullable().optional(),
});

const updateProjectInput = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  name: z.string().trim().min(1).optional(),
  address: addressSchema.optional(),
  status: z.enum(['draft', 'active', 'paused', 'completed', 'archived']).optional(),
  started_at: z.string().nullable().optional(),
  due_at: z.string().nullable().optional(),
  projectType: projectTypeSchema.nullable().optional(),
  priority: projectPrioritySchema.optional(),
  constructionStartsAt: z.string().nullable().optional(),
});

const SELECT_FIELDS = 'id, name, status, client_id, address_zip, address_street, address_number, address_neighborhood, address_city, address_state, started_at, due_at, current_stage_id, project_type, priority, construction_starts_at, created_at';

export const projectsRouter = router({
  list: authedProcedure
    .input(z.object({
      companyId: z.string().uuid(),
      projectType: projectTypeSchema.optional(),
      priority: projectPrioritySchema.optional(),
    }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      let query = ctx.supabase
        .from('projects')
        .select(SELECT_FIELDS)
        .eq('company_id', input.companyId)
        .order('created_at', { ascending: false });

      if (input.projectType) {
        query = query.eq('project_type', input.projectType);
      }

      if (input.priority) {
        query = query.eq('priority', input.priority);
      }

      const { data, error } = await query;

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
        ...(input.projectType !== undefined && { project_type: input.projectType }),
        ...(input.priority !== undefined && { priority: input.priority }),
        ...(input.constructionStartsAt !== undefined && { construction_starts_at: input.constructionStartsAt }),
      })
      .select('id, name, status, client_id, created_at')
      .single();

    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return data;
  }),

  update: authedProcedure.input(updateProjectInput).mutation(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId);

    const patch: {
      name?: string;
      status?: 'draft' | 'active' | 'paused' | 'completed' | 'archived';
      started_at?: string | null;
      due_at?: string | null;
      address_zip?: string;
      address_street?: string;
      address_number?: string;
      address_neighborhood?: string;
      address_city?: string;
      address_state?: string;
      project_type?: string | null;
      priority?: string;
      construction_starts_at?: string | null;
    } = {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.status !== undefined && { status: input.status }),
      ...(input.started_at !== undefined && { started_at: input.started_at }),
      ...(input.due_at !== undefined && { due_at: input.due_at }),
      ...(input.projectType !== undefined && { project_type: input.projectType }),
      ...(input.priority !== undefined && { priority: input.priority }),
      ...(input.constructionStartsAt !== undefined && { construction_starts_at: input.constructionStartsAt }),
      ...(input.address && {
        address_zip: input.address.zip,
        address_street: input.address.street,
        address_number: input.address.number,
        address_neighborhood: input.address.neighborhood,
        address_city: input.address.city,
        address_state: input.address.state,
      }),
    };

    // Auto-populate started_at and due_at when project is transitioning from draft -> active
    if (input.status === 'active') {
      const { data: currentProject } = await ctx.supabase
        .from('projects')
        .select('status, started_at, due_at')
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .single();

      if (currentProject && currentProject.status === 'draft') {
        const today = new Date();
        const todayIso = today.toISOString().slice(0, 10);

        // started_at = hoje (se não estiver já definido e não veio no input)
        if (!currentProject.started_at && patch.started_at === undefined) {
          patch.started_at = todayIso;
        }

        // due_at = hoje + default da company (se não estiver já definido e não veio no input)
        if (!currentProject.due_at && patch.due_at === undefined) {
          const { data: companyData } = await ctx.supabase
            .from('companies')
            .select('default_project_duration_days')
            .eq('id', input.companyId)
            .single();

          const durationDays = companyData?.default_project_duration_days;
          if (durationDays && durationDays > 0) {
            const due = new Date(today);
            due.setDate(due.getDate() + durationDays);
            patch.due_at = due.toISOString().slice(0, 10);
          }
        }
      }
    }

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

  setCurrentStage: authedProcedure
    .input(z.object({
      projectId: z.string().uuid(),
      companyId: z.string().uuid(),
      stageId: z.string().uuid().nullable(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data, error } = await ctx.supabase
        .from('projects')
        .update({ current_stage_id: input.stageId })
        .eq('id', input.projectId)
        .eq('company_id', input.companyId)
        .select(SELECT_FIELDS)
        .single();

      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return data;
    }),
});
