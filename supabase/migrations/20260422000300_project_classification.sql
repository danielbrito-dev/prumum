-- Sprint 6: Classificação do projeto
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS project_type text;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'medium';
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS construction_starts_at date;

CREATE INDEX IF NOT EXISTS idx_projects_priority ON public.projects(priority);
CREATE INDEX IF NOT EXISTS idx_projects_type ON public.projects(project_type);
