-- Prumum — Tabela de auditoria
--
-- Registra automaticamente toda exclusão e edição no sistema via triggers.
-- Guarda: quem, quando, o quê, ação, valores anterior e novo.

create type public.audit_action as enum ('update', 'delete');

create table public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  -- Quem
  user_id     uuid references auth.users(id) on delete set null,
  -- Quando
  performed_at timestamptz not null default now(),
  -- O quê
  table_name  text not null,
  record_id   text not null,
  -- Tipo
  action      public.audit_action not null,
  -- Valores (JSONB pra flexibilidade — guarda o row inteiro)
  old_values  jsonb,
  new_values  jsonb,
  -- Contexto extra (company_id pra filtrar por tenant se necessário)
  company_id  uuid,
  -- Metadados opcionais (IP, user-agent, etc — pra uso futuro)
  metadata    jsonb
);

create index on public.audit_log (table_name, record_id);
create index on public.audit_log (user_id);
create index on public.audit_log (performed_at);
create index on public.audit_log (company_id);
create index on public.audit_log (action);

-- =========================================================================
-- Função genérica de auditoria
-- =========================================================================
--
-- Captura auth.uid() automaticamente (funciona com RLS/JWT do Supabase).
-- Para deletes: guarda old_values com o row completo.
-- Para updates: guarda old_values e new_values, mas só os campos que mudaram.
-- Extrai company_id do row se existir (a maioria das tabelas tem).

create or replace function public.audit_trigger_fn()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_company_id uuid;
  v_old jsonb;
  v_new jsonb;
  v_changes_old jsonb;
  v_changes_new jsonb;
  v_key text;
begin
  -- Pega o user autenticado (via JWT do Supabase)
  v_user_id := auth.uid();

  if (TG_OP = 'DELETE') then
    v_old := to_jsonb(OLD);
    -- Tenta extrair company_id do row
    v_company_id := (v_old ->> 'company_id')::uuid;

    insert into public.audit_log (user_id, table_name, record_id, action, old_values, company_id)
    values (v_user_id, TG_TABLE_NAME, OLD.id::text, 'delete', v_old, v_company_id);

    return OLD;

  elsif (TG_OP = 'UPDATE') then
    v_old := to_jsonb(OLD);
    v_new := to_jsonb(NEW);
    v_company_id := (v_new ->> 'company_id')::uuid;

    -- Calcula diff: só campos que realmente mudaram
    v_changes_old := '{}'::jsonb;
    v_changes_new := '{}'::jsonb;

    for v_key in select jsonb_object_keys(v_new)
    loop
      -- Ignora updated_at (muda sempre) e campos iguais
      if v_key != 'updated_at' and (v_old ->> v_key) is distinct from (v_new ->> v_key) then
        v_changes_old := v_changes_old || jsonb_build_object(v_key, v_old -> v_key);
        v_changes_new := v_changes_new || jsonb_build_object(v_key, v_new -> v_key);
      end if;
    end loop;

    -- Só registra se algo realmente mudou (além de updated_at)
    if v_changes_old != '{}'::jsonb then
      insert into public.audit_log (user_id, table_name, record_id, action, old_values, new_values, company_id)
      values (v_user_id, TG_TABLE_NAME, NEW.id::text, 'update', v_changes_old, v_changes_new, v_company_id);
    end if;

    return NEW;
  end if;

  return null;
end;
$$;

-- =========================================================================
-- Attach triggers em todas as tabelas de domínio
-- =========================================================================

do $$
declare t text;
begin
  for t in
    select unnest(array[
      'companies',
      'memberships',
      'invites',
      'clients',
      'client_access',
      'projects',
      'project_stages',
      'project_files',
      'project_client_portal_sections',
      'project_delivery_items',
      'project_delivery_assets',
      'project_journal_entries',
      'project_client_guides'
    ])
  loop
    execute format(
      'create trigger trg_%I_audit
       after update or delete on public.%I
       for each row execute function public.audit_trigger_fn();',
      t, t
    );
  end loop;
end $$;

-- =========================================================================
-- RLS — apenas service_role e owners/admins podem ler a auditoria
-- =========================================================================

alter table public.audit_log enable row level security;

create policy "team reads audit of their company"
  on public.audit_log for select
  to authenticated
  using (
    company_id in (select public.current_user_company_ids())
    and public.current_user_role_in(company_id) in ('owner', 'admin')
  );
