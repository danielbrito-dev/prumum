-- Tabelas separadas para Imagens e 3D (independente de project_delivery_items)

create table public.project_image_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  project_id uuid not null references public.projects(id),
  category text,
  title text not null,
  description text,
  content_type public.delivery_content_type not null default 'image',
  visibility public.file_visibility not null default 'internal',
  created_by_user_id uuid references public.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_project_image_items_project on public.project_image_items(project_id);
create index idx_project_image_items_company on public.project_image_items(company_id);
create index idx_project_image_items_visibility on public.project_image_items(visibility);

create table public.project_image_assets (
  id uuid primary key default gen_random_uuid(),
  image_item_id uuid not null references public.project_image_items(id) on delete cascade,
  asset_type public.delivery_content_type not null default 'image',
  storage_path text,
  external_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_project_image_assets_item on public.project_image_assets(image_item_id);

-- Trigger updated_at
create trigger set_updated_at_project_image_items
  before update on public.project_image_items
  for each row execute function public.set_updated_at();

create trigger set_updated_at_project_image_assets
  before update on public.project_image_assets
  for each row execute function public.set_updated_at();

-- RLS
alter table public.project_image_items enable row level security;
alter table public.project_image_assets enable row level security;

-- Equipe: CRUD completo nos itens da sua company
create policy "team_image_items_all" on public.project_image_items
  for all using (company_id in (select public.current_user_company_ids()));

-- Equipe: CRUD nos assets via item da company
create policy "team_image_assets_all" on public.project_image_assets
  for all using (
    image_item_id in (
      select id from public.project_image_items
      where company_id in (select public.current_user_company_ids())
    )
  );

-- Cliente: leitura de itens visíveis do seu projeto
create policy "client_image_items_select" on public.project_image_items
  for select using (
    visibility = 'client'
    and project_id in (
      select p.id from public.projects p
      join public.clients c on c.id = p.client_id
      where c.id in (select public.current_user_client_ids())
    )
  );

-- Cliente: leitura de assets de itens visíveis
create policy "client_image_assets_select" on public.project_image_assets
  for select using (
    image_item_id in (
      select id from public.project_image_items
      where visibility = 'client'
        and project_id in (
          select p.id from public.projects p
          join public.clients c on c.id = p.client_id
          where c.id in (select public.current_user_client_ids())
        )
    )
  );

-- Audit log triggers
create trigger audit_project_image_items
  after update or delete on public.project_image_items
  for each row execute function public.audit_trigger_fn();

create trigger audit_project_image_assets
  after update or delete on public.project_image_assets
  for each row execute function public.audit_trigger_fn();
