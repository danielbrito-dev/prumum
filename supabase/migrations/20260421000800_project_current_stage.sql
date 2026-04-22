-- Fase atual do projeto (para kanban)
ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS current_stage_id uuid REFERENCES public.company_stages(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_projects_current_stage ON public.projects(current_stage_id);
