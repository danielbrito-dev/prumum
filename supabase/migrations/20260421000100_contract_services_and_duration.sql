-- Serviços vinculados ao contrato
CREATE TABLE IF NOT EXISTS public.contract_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  custom_name text,
  custom_price numeric(12,2),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contract_services_contract ON public.contract_services(contract_id);
ALTER TABLE public.contract_services ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team_contract_services_all" ON public.contract_services
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

-- Campos de duração no contrato
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS starts_at date;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS expires_at date;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS duration_months integer;

-- Campos de pausa (Sprint 5 prep)
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS paused_at date;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS pause_reason text;
ALTER TABLE public.contracts ADD COLUMN IF NOT EXISTS max_pause_months integer DEFAULT 5;
