-- Sprint 3: vínculo serviço ↔ fase + aprovação de fases

-- Vínculo serviço ↔ fase do projeto
CREATE TABLE IF NOT EXISTS public.project_stage_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stage_id uuid NOT NULL REFERENCES public.project_stages(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_stage_services_stage ON public.project_stage_services(stage_id);
ALTER TABLE public.project_stage_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team_stage_services_all" ON public.project_stage_services
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

-- Campos de aprovação nas fases
ALTER TABLE public.project_stages ADD COLUMN IF NOT EXISTS approval_status text DEFAULT 'pending';
ALTER TABLE public.project_stages ADD COLUMN IF NOT EXISTS approval_deadline date;
ALTER TABLE public.project_stages ADD COLUMN IF NOT EXISTS approved_at timestamptz;
ALTER TABLE public.project_stages ADD COLUMN IF NOT EXISTS approved_by_user_id uuid REFERENCES public.users(id);
