-- Sprint 10: Time tracking (apontamentos de horas)

CREATE TABLE IF NOT EXISTS public.time_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  task_id uuid REFERENCES public.tasks(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL,
  ended_at timestamptz,
  duration_minutes integer,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_time_entries_company ON public.time_entries(company_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_project ON public.time_entries(project_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_user ON public.time_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_task ON public.time_entries(task_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_started_at ON public.time_entries(started_at);

-- Apenas 1 timer ativo por user (ended_at IS NULL).
CREATE UNIQUE INDEX IF NOT EXISTS idx_time_entries_active_per_user
  ON public.time_entries(user_id)
  WHERE ended_at IS NULL;

ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "team_time_entries_all" ON public.time_entries;
CREATE POLICY "team_time_entries_all" ON public.time_entries
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

DROP TRIGGER IF EXISTS set_updated_at_time_entries ON public.time_entries;
CREATE TRIGGER set_updated_at_time_entries
  BEFORE UPDATE ON public.time_entries FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
