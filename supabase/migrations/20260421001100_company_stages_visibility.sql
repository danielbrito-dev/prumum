-- Visibilidade das fases para o cliente
ALTER TABLE public.company_stages
  ADD COLUMN IF NOT EXISTS is_visible_to_client boolean NOT NULL DEFAULT true;

-- Fase alternativa para mostrar ao cliente quando a real é interna
ALTER TABLE public.company_stages
  ADD COLUMN IF NOT EXISTS client_fallback_stage_id uuid REFERENCES public.company_stages(id) ON DELETE SET NULL;
