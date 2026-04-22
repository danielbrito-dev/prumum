-- Nome do template deve ser único por empresa (case-insensitive, apenas ativos)
CREATE UNIQUE INDEX IF NOT EXISTS uniq_contract_templates_name
  ON public.contract_templates (COALESCE(company_id::text, 'SYSTEM'), lower(name))
  WHERE status = 'active';
