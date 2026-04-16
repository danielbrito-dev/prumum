-- Prumum — storage bucket para arquivos de projeto.
-- Convenção de path: {company_id}/{project_id}/{filename}

insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', false)
on conflict (id) do nothing;

-- Equipe lê tudo da própria company.
create policy "team reads project files"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] in (
      select company_id::text from public.memberships
      where user_id = auth.uid() and status = 'active'
    )
  );

-- Cliente_viewer lê arquivos do projeto do seu client (apenas visibility=client
-- — controle granular fica no project_files; aqui filtramos por client_id).
create policy "client_viewer reads files of own project"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'project-files'
    and (storage.foldername(name))[2] in (
      select p.id::text from public.projects p
      where p.client_id in (select public.current_user_client_ids())
    )
  );

-- Equipe escreve.
create policy "team writes project files"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] in (
      select company_id::text from public.memberships
      where user_id = auth.uid() and status = 'active'
    )
  );

create policy "team updates project files"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] in (
      select company_id::text from public.memberships
      where user_id = auth.uid() and status = 'active'
    )
  );

create policy "team deletes project files"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'project-files'
    and (storage.foldername(name))[1] in (
      select company_id::text from public.memberships
      where user_id = auth.uid() and status = 'active'
    )
  );
