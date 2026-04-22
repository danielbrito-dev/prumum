ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS default_project_duration_days integer;
