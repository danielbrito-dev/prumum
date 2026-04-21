-- Sprint 4: vincular entregas a fases/serviços + aditivos contratuais

-- Vincular entregas a fases e serviços
ALTER TABLE public.project_delivery_items ADD COLUMN IF NOT EXISTS stage_id uuid REFERENCES public.project_stages(id) ON DELETE SET NULL;
ALTER TABLE public.project_delivery_items ADD COLUMN IF NOT EXISTS service_id uuid REFERENCES public.services(id) ON DELETE SET NULL;

-- Aditivos contratuais
CREATE TABLE IF NOT EXISTS public.contract_addenda (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  title text NOT NULL,
  description text,
  additional_value numeric(12,2),
  change_type text NOT NULL DEFAULT 'minor',
  status text NOT NULL DEFAULT 'draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contract_addenda_contract ON public.contract_addenda(contract_id);
ALTER TABLE public.contract_addenda ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team_addenda_all" ON public.contract_addenda
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));
CREATE TRIGGER set_updated_at_contract_addenda
  BEFORE UPDATE ON public.contract_addenda FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
