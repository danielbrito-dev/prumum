-- Prumum — Row Level Security
--
-- Perfis de acesso:
--   - Membro de equipe (memberships.status = active): acesso amplo dentro da company.
--   - Cliente externo (client_access.status = active, role = client_viewer):
--     acesso restrito ao seu próprio client + recursos vinculados.
--   - service_role bypassa RLS (usado pelo backend pra ações administrativas).

-- =========================================================================
-- USERS — usuário só lê o próprio perfil (ou outros perfis da mesma company
-- via join controlado pelo backend; aqui mantemos só self-read por padrão).
-- =========================================================================

alter table public.users enable row level security;

create policy "user reads own profile"
  on public.users for select
  to authenticated
  using (id = auth.uid());

create policy "user updates own profile"
  on public.users for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- =========================================================================
-- COMPANIES — leitura por membros ativos; updates só por owner.
-- =========================================================================

alter table public.companies enable row level security;

create policy "members read their companies"
  on public.companies for select
  to authenticated
  using (id in (select public.current_user_company_ids()));

create policy "owner updates company"
  on public.companies for update
  to authenticated
  using (public.current_user_role_in(id) = 'owner')
  with check (public.current_user_role_in(id) = 'owner');

-- INSERT é feito pelo backend via service_role no fluxo de onboarding
-- (usuário cria conta → backend cria company + membership owner).

-- =========================================================================
-- MEMBERSHIPS — membros leem; owner/admin gerenciam.
-- =========================================================================

alter table public.memberships enable row level security;

create policy "members read memberships of their companies"
  on public.memberships for select
  to authenticated
  using (company_id in (select public.current_user_company_ids()));

create policy "owner/admin manage memberships"
  on public.memberships for all
  to authenticated
  using (public.current_user_role_in(company_id) in ('owner', 'admin'))
  with check (public.current_user_role_in(company_id) in ('owner', 'admin'));

-- =========================================================================
-- INVITES — owner/admin criam/leem; aceitação via service_role no backend.
-- =========================================================================

alter table public.invites enable row level security;

create policy "owner/admin manage invites"
  on public.invites for all
  to authenticated
  using (public.current_user_role_in(company_id) in ('owner', 'admin'))
  with check (public.current_user_role_in(company_id) in ('owner', 'admin'));

-- =========================================================================
-- CLIENTS — equipe gerencia dentro da company; cliente_viewer só lê o próprio.
-- =========================================================================

alter table public.clients enable row level security;

create policy "team manages clients in their company"
  on public.clients for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

create policy "client_viewer reads own client record"
  on public.clients for select
  to authenticated
  using (id in (select public.current_user_client_ids()));

-- =========================================================================
-- CLIENT_ACCESS — owner/admin/member criam; cliente lê o próprio vínculo.
-- =========================================================================

alter table public.client_access enable row level security;

create policy "team manages client_access in their company"
  on public.client_access for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

create policy "client reads own client_access"
  on public.client_access for select
  to authenticated
  using (user_id = auth.uid());

-- =========================================================================
-- PROJECTS — equipe gerencia; cliente lê projetos do próprio cliente.
-- =========================================================================

alter table public.projects enable row level security;

create policy "team manages projects in their company"
  on public.projects for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

create policy "client_viewer reads projects of their client"
  on public.projects for select
  to authenticated
  using (client_id in (select public.current_user_client_ids()));

-- =========================================================================
-- PROJECT_STAGES — derivam autorização do projeto.
-- =========================================================================

alter table public.project_stages enable row level security;

create policy "team manages stages"
  on public.project_stages for all
  to authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_stages.project_id
        and p.company_id in (select public.current_user_company_ids())
    )
  )
  with check (
    exists (
      select 1 from public.projects p
      where p.id = project_stages.project_id
        and p.company_id in (select public.current_user_company_ids())
    )
  );

create policy "client_viewer reads stages of their projects"
  on public.project_stages for select
  to authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_stages.project_id
        and p.client_id in (select public.current_user_client_ids())
    )
  );

-- =========================================================================
-- PROJECT_FILES — equipe gerencia; cliente lê apenas visibility=client.
-- =========================================================================

alter table public.project_files enable row level security;

create policy "team manages project files"
  on public.project_files for all
  to authenticated
  using (
    exists (
      select 1 from public.projects p
      where p.id = project_files.project_id
        and p.company_id in (select public.current_user_company_ids())
    )
  )
  with check (
    exists (
      select 1 from public.projects p
      where p.id = project_files.project_id
        and p.company_id in (select public.current_user_company_ids())
    )
  );

create policy "client_viewer reads shared files of their projects"
  on public.project_files for select
  to authenticated
  using (
    visibility = 'client'
    and exists (
      select 1 from public.projects p
      where p.id = project_files.project_id
        and p.client_id in (select public.current_user_client_ids())
    )
  );
