-- Catálogo de cômodos da empresa (sugestões reutilizáveis)
CREATE TABLE IF NOT EXISTS public.company_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, name)
);

CREATE INDEX IF NOT EXISTS idx_company_rooms_company ON public.company_rooms(company_id);

ALTER TABLE public.company_rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "team_company_rooms_all" ON public.company_rooms;
CREATE POLICY "team_company_rooms_all" ON public.company_rooms
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

DROP TRIGGER IF EXISTS set_updated_at_company_rooms ON public.company_rooms;
CREATE TRIGGER set_updated_at_company_rooms
  BEFORE UPDATE ON public.company_rooms FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Catálogo de fases da empresa (templates de fases reutilizáveis)
CREATE TABLE IF NOT EXISTS public.company_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, name)
);

CREATE INDEX IF NOT EXISTS idx_company_stages_company ON public.company_stages(company_id);

ALTER TABLE public.company_stages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "team_company_stages_all" ON public.company_stages;
CREATE POLICY "team_company_stages_all" ON public.company_stages
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

DROP TRIGGER IF EXISTS set_updated_at_company_stages ON public.company_stages;
CREATE TRIGGER set_updated_at_company_stages
  BEFORE UPDATE ON public.company_stages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
