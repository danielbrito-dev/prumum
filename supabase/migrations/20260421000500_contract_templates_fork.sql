-- Forked templates: empresa customiza template do sistema, original some pra ela
ALTER TABLE public.contract_templates
  ADD COLUMN IF NOT EXISTS forked_from_id uuid REFERENCES public.contract_templates(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_contract_templates_forked_from ON public.contract_templates(forked_from_id);
