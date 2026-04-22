-- Prazo padrão do serviço (em dias)
ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS default_duration_days integer;

-- Prazo customizado do serviço dentro do contrato
ALTER TABLE public.contract_services
  ADD COLUMN IF NOT EXISTS custom_duration_days integer;
