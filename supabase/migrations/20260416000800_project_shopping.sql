-- Tabelas separadas para Lista de Compras (independente de project_delivery_items)

create table public.project_shopping_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id),
  project_id uuid not null references public.projects(id),
  category text,
  title text not null,
  description text,
  content_type public.delivery_content_type not null default 'spreadsheet',
  visibility public.file_visibility not null default 'internal',
  created_by_user_id uuid references public.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_project_shopping_items_project on public.project_shopping_items(project_id);
create index idx_project_shopping_items_company on public.project_shopping_items(company_id);

create table public.project_shopping_assets (
  id uuid primary key default gen_random_uuid(),
  shopping_item_id uuid not null references public.project_shopping_items(id) on delete cascade,
  asset_type public.delivery_content_type not null default 'file',
  storage_path text,
  external_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_project_shopping_assets_item on public.project_shopping_assets(shopping_item_id);

-- Triggers
create trigger set_updated_at_project_shopping_items
  before update on public.project_shopping_items
  for each row execute function public.set_updated_at();

create trigger set_updated_at_project_shopping_assets
  before update on public.project_shopping_assets
  for each row execute function public.set_updated_at();

-- RLS
alter table public.project_shopping_items enable row level security;
alter table public.project_shopping_assets enable row level security;

create policy "team_shopping_items_all" on public.project_shopping_items
  for all using (company_id in (select public.current_user_company_ids()));

create policy "team_shopping_assets_all" on public.project_shopping_assets
  for all using (
    shopping_item_id in (
      select id from public.project_shopping_items
      where company_id in (select public.current_user_company_ids())
    )
  );

create policy "client_shopping_items_select" on public.project_shopping_items
  for select using (
    visibility = 'client'
    and project_id in (
      select p.id from public.projects p
      join public.clients c on c.id = p.client_id
      where c.id in (select public.current_user_client_ids())
    )
  );

create policy "client_shopping_assets_select" on public.project_shopping_assets
  for select using (
    shopping_item_id in (
      select id from public.project_shopping_items
      where visibility = 'client'
        and project_id in (
          select p.id from public.projects p
          join public.clients c on c.id = p.client_id
          where c.id in (select public.current_user_client_ids())
        )
    )
  );

-- Audit
create trigger audit_project_shopping_items
  after update or delete on public.project_shopping_items
  for each row execute function public.audit_trigger_fn();

create trigger audit_project_shopping_assets
  after update or delete on public.project_shopping_assets
  for each row execute function public.audit_trigger_fn();
