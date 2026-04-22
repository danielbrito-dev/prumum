-- Portal do Cliente — 5 novas tabelas conforme feature-client-communication-portal.md

create type public.portal_section_type as enum (
  'deliveries', 'journal', 'images', 'shopping_list',
  'client_manual', 'construction_manual'
);

create type public.delivery_content_type as enum (
  'file', 'image', 'pdf', 'spreadsheet', 'link', 'rich_text'
);

create type public.guide_type as enum (
  'client_manual', 'construction_manual'
);

-- 1. Seções do portal (configuração por projeto)
create table public.project_client_portal_sections (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  project_id  uuid not null references public.projects(id) on delete cascade,
  type        public.portal_section_type not null,
  title       text not null,
  description text,
  sort_order  int not null default 0,
  is_enabled  boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (project_id, type)
);

create index on public.project_client_portal_sections (project_id);

-- 2. Entregas (delivery items)
create table public.project_delivery_items (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies(id) on delete cascade,
  project_id          uuid not null references public.projects(id) on delete cascade,
  section_type        public.portal_section_type not null default 'deliveries',
  category            text,
  title               text not null,
  description         text,
  content_type        public.delivery_content_type not null default 'file',
  visibility          public.file_visibility not null default 'internal',
  created_by_user_id  uuid references public.users(id) on delete set null,
  published_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index on public.project_delivery_items (project_id);
create index on public.project_delivery_items (company_id);
create index on public.project_delivery_items (visibility);

-- 3. Assets de entrega (arquivos/links vinculados a um delivery item)
create table public.project_delivery_assets (
  id                uuid primary key default gen_random_uuid(),
  delivery_item_id  uuid not null references public.project_delivery_items(id) on delete cascade,
  asset_type        public.delivery_content_type not null,
  storage_path      text,
  external_url      text,
  text_content      text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index on public.project_delivery_assets (delivery_item_id);

-- 4. Diário de projeto
create table public.project_journal_entries (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies(id) on delete cascade,
  project_id          uuid not null references public.projects(id) on delete cascade,
  title               text not null,
  content             text,
  visibility          public.file_visibility not null default 'internal',
  created_by_user_id  uuid references public.users(id) on delete set null,
  entry_date          date not null default current_date,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index on public.project_journal_entries (project_id);
create index on public.project_journal_entries (entry_date);

-- 5. Guias (manual do cliente + manual de obra)
create table public.project_client_guides (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies(id) on delete cascade,
  project_id          uuid not null references public.projects(id) on delete cascade,
  guide_type          public.guide_type not null,
  title               text not null,
  content             text,
  visibility          public.file_visibility not null default 'client',
  created_by_user_id  uuid references public.users(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (project_id, guide_type)
);

create index on public.project_client_guides (project_id);

-- updated_at triggers
do $$
declare t text;
begin
  for t in
    select unnest(array[
      'project_client_portal_sections',
      'project_delivery_items',
      'project_delivery_assets',
      'project_journal_entries',
      'project_client_guides'
    ])
  loop
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I
       for each row execute function public.set_updated_at();',
      t, t
    );
  end loop;
end $$;
