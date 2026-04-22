-- Cada fase aplica um status ao projeto quando ele entra nela (como no Jira)
ALTER TABLE public.company_stages
  ADD COLUMN IF NOT EXISTS project_status_on_enter text NOT NULL DEFAULT 'active';
