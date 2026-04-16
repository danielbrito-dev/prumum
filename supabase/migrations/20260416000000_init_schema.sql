-- Prumum — schema inicial conforme docs/account-and-company-onboarding.md
--
-- Modelo:
--   users         identidade global da pessoa (espelho de auth.users)
--   companies     workspaces multi-tenant
--   memberships   vínculo user×company com role e status (equipe interna)
--   invites       convites por e-mail (equipe ou cliente)
--   clients       cliente de negócio do escritório (sem login obrigatório)
--   client_access vínculo user×client (login externo restrito)
--   projects/project_stages/project_files  operacional do escritório

create extension if not exists "pgcrypto";

-- =========================================================================
-- 1. ENUM TYPES
-- =========================================================================

create type public.user_status         as enum ('active', 'inactive', 'blocked');
create type public.company_status      as enum ('trial', 'active', 'inactive', 'suspended', 'cancelled');
create type public.company_plan        as enum ('pilot', 'starter', 'pro', 'enterprise');
create type public.membership_role     as enum ('owner', 'admin', 'member');
create type public.membership_status   as enum ('pending', 'active', 'revoked');
create type public.invite_kind         as enum ('team', 'client');
create type public.invite_status       as enum ('pending', 'accepted', 'expired', 'cancelled');
create type public.client_status       as enum ('active', 'inactive');
create type public.client_access_role  as enum ('client_viewer');
create type public.client_access_status as enum ('pending', 'active', 'revoked');
create type public.project_status      as enum ('draft', 'active', 'paused', 'completed', 'archived');
create type public.stage_status        as enum ('pending', 'in_progress', 'done');
create type public.file_visibility     as enum ('internal', 'client');

-- =========================================================================
-- 2. USERS — espelho de auth.users com dados de perfil
-- =========================================================================

create table public.users (
  id                uuid primary key references auth.users(id) on delete cascade,
  name              text not null,
  email             text not null unique,
  email_verified_at timestamptz,
  status            public.user_status not null default 'active',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index on public.users (email);

-- Trigger que auto-cria public.users quando alguém se cadastra via Supabase Auth.
-- Lê name/email do raw_user_meta_data se vier preenchido; senão fallback no email.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, name, email, email_verified_at)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email,
    new.email_confirmed_at
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- =========================================================================
-- 3. COMPANIES
-- =========================================================================

create table public.companies (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text not null unique,
  cnpj        text unique,
  phone       text,
  status      public.company_status not null default 'trial',
  plan        public.company_plan not null default 'pilot',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index on public.companies (status);
create index on public.companies (cnpj) where cnpj is not null;

-- =========================================================================
-- 4. MEMBERSHIPS — equipe interna
-- =========================================================================

create table public.memberships (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.users(id) on delete cascade,
  company_id  uuid not null references public.companies(id) on delete cascade,
  role        public.membership_role not null default 'member',
  status      public.membership_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, company_id)
);

create index on public.memberships (user_id);
create index on public.memberships (company_id);

-- Helper: companies onde o usuário autenticado tem membership ativo.
create or replace function public.current_user_company_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select company_id
  from public.memberships
  where user_id = auth.uid()
    and status  = 'active'
$$;

-- Helper: papel do usuário em uma company específica (null se não for membro).
create or replace function public.current_user_role_in(company uuid)
returns public.membership_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.memberships
  where user_id = auth.uid()
    and company_id = company
    and status = 'active'
  limit 1
$$;

-- =========================================================================
-- 5. INVITES — usado para equipe (kind=team) e para cliente (kind=client)
-- =========================================================================

create table public.invites (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies(id) on delete cascade,
  email               text not null,
  kind                public.invite_kind not null,
  -- para kind=team: papel desejado no membership
  role                public.membership_role,
  -- para kind=client: cliente ao qual o user terá client_access
  client_id           uuid,
  token               text not null unique,
  status              public.invite_status not null default 'pending',
  expires_at          timestamptz not null default (now() + interval '14 days'),
  accepted_at         timestamptz,
  invited_by_user_id  uuid references public.users(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  -- consistência: team exige role; client exige client_id
  constraint invite_kind_consistency check (
    (kind = 'team'   and role is not null and client_id is null) or
    (kind = 'client' and client_id is not null)
  )
);

create index on public.invites (company_id);
create index on public.invites (email);
create index on public.invites (status);

-- =========================================================================
-- 6. CLIENTS
-- =========================================================================

create table public.clients (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  name        text not null,
  email       text,
  phone       text,
  document    text,
  status      public.client_status not null default 'active',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index on public.clients (company_id);

-- FK adiada do invites→clients (clients agora existe)
alter table public.invites
  add constraint invites_client_id_fkey
  foreign key (client_id) references public.clients(id) on delete cascade;

-- =========================================================================
-- 7. CLIENT_ACCESS — vínculo user×client (login externo restrito)
-- =========================================================================

create table public.client_access (
  id           uuid primary key default gen_random_uuid(),
  company_id   uuid not null references public.companies(id) on delete cascade,
  client_id    uuid not null references public.clients(id) on delete cascade,
  user_id      uuid not null references public.users(id) on delete cascade,
  access_role  public.client_access_role not null default 'client_viewer',
  status       public.client_access_status not null default 'pending',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (client_id, user_id)
);

create index on public.client_access (user_id);
create index on public.client_access (client_id);
create index on public.client_access (company_id);

-- Helper: clients que o usuário pode visualizar via client_access ativo.
create or replace function public.current_user_client_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select client_id
  from public.client_access
  where user_id = auth.uid()
    and status = 'active'
$$;

-- =========================================================================
-- 8. PROJECTS / STAGES / FILES
-- =========================================================================

create table public.projects (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  client_id   uuid not null references public.clients(id) on delete restrict,
  name        text not null,
  status      public.project_status not null default 'draft',
  started_at  timestamptz,
  due_at      timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index on public.projects (company_id);
create index on public.projects (client_id);

create table public.project_stages (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.projects(id) on delete cascade,
  name         text not null,
  order_index  int  not null,
  status       public.stage_status not null default 'pending',
  due_at       timestamptz,
  completed_at timestamptz,
  unique (project_id, order_index)
);

create index on public.project_stages (project_id);

create table public.project_files (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects(id) on delete cascade,
  bucket_path text not null,
  label       text not null,
  visibility  public.file_visibility not null default 'internal',
  created_at  timestamptz not null default now()
);

create index on public.project_files (project_id);

-- =========================================================================
-- 9. UPDATED_AT triggers — automatiza updated_at em todas as tabelas
-- =========================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

do $$
declare t text;
begin
  for t in
    select unnest(array[
      'users','companies','memberships','invites','clients',
      'client_access','projects'
    ])
  loop
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I
       for each row execute function public.set_updated_at();',
      t, t
    );
  end loop;
end $$;
