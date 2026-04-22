-- RLS para as 5 tabelas do portal do cliente.

-- portal_sections
alter table public.project_client_portal_sections enable row level security;

create policy "team manages portal sections"
  on public.project_client_portal_sections for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

-- delivery_items
alter table public.project_delivery_items enable row level security;

create policy "team manages delivery items"
  on public.project_delivery_items for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

create policy "client_viewer reads visible delivery items"
  on public.project_delivery_items for select
  to authenticated
  using (
    visibility = 'client'
    and project_id in (
      select p.id from public.projects p
      where p.client_id in (select public.current_user_client_ids())
    )
  );

-- delivery_assets
alter table public.project_delivery_assets enable row level security;

create policy "team manages delivery assets"
  on public.project_delivery_assets for all
  to authenticated
  using (
    exists (
      select 1 from public.project_delivery_items di
      where di.id = project_delivery_assets.delivery_item_id
        and di.company_id in (select public.current_user_company_ids())
    )
  )
  with check (
    exists (
      select 1 from public.project_delivery_items di
      where di.id = project_delivery_assets.delivery_item_id
        and di.company_id in (select public.current_user_company_ids())
    )
  );

create policy "client_viewer reads assets of visible items"
  on public.project_delivery_assets for select
  to authenticated
  using (
    exists (
      select 1 from public.project_delivery_items di
      where di.id = project_delivery_assets.delivery_item_id
        and di.visibility = 'client'
        and di.project_id in (
          select p.id from public.projects p
          where p.client_id in (select public.current_user_client_ids())
        )
    )
  );

-- journal_entries
alter table public.project_journal_entries enable row level security;

create policy "team manages journal entries"
  on public.project_journal_entries for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

create policy "client_viewer reads visible journal entries"
  on public.project_journal_entries for select
  to authenticated
  using (
    visibility = 'client'
    and project_id in (
      select p.id from public.projects p
      where p.client_id in (select public.current_user_client_ids())
    )
  );

-- client_guides
alter table public.project_client_guides enable row level security;

create policy "team manages client guides"
  on public.project_client_guides for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

create policy "client_viewer reads visible guides"
  on public.project_client_guides for select
  to authenticated
  using (
    visibility = 'client'
    and project_id in (
      select p.id from public.projects p
      where p.client_id in (select public.current_user_client_ids())
    )
  );
