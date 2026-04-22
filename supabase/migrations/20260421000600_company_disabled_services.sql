-- Serviços desabilitados por empresa (opt-out individual)
CREATE TABLE IF NOT EXISTS public.company_disabled_services (
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  disabled_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (company_id, service_id)
);

CREATE INDEX IF NOT EXISTS idx_company_disabled_services_company ON public.company_disabled_services(company_id);

ALTER TABLE public.company_disabled_services ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "team_disabled_services_all" ON public.company_disabled_services;
CREATE POLICY "team_disabled_services_all" ON public.company_disabled_services
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));
