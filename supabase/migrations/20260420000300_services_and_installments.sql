-- Catálogo de serviços (sistema + empresa)
CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id), -- NULL = serviço do sistema
  name text NOT NULL,
  description text,
  category text,
  default_price numeric(12,2),
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active', -- active, archived
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_services_company ON public.services(company_id);

-- RLS
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "team_services_all" ON public.services
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

CREATE POLICY "anyone_reads_system_services" ON public.services
  FOR SELECT USING (company_id IS NULL);

-- Trigger updated_at
CREATE TRIGGER set_updated_at_services
  BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------
-- Parcelas de contrato
-- -----------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contract_installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  description text NOT NULL,
  value numeric(12,2) NOT NULL,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'pending', -- pending, paid, cancelled
  paid_at date,
  payment_method text,
  notes text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contract_installments_contract ON public.contract_installments(contract_id);
CREATE INDEX IF NOT EXISTS idx_contract_installments_company ON public.contract_installments(company_id);

-- RLS
ALTER TABLE public.contract_installments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "team_installments_all" ON public.contract_installments
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

-- Triggers
CREATE TRIGGER set_updated_at_contract_installments
  BEFORE UPDATE ON public.contract_installments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER audit_contract_installments
  AFTER UPDATE OR DELETE ON public.contract_installments FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();

-- -----------------------------------------------------------------------
-- Seed: serviços do sistema (company_id NULL)
-- -----------------------------------------------------------------------

-- Categoria PROJETO (15 itens)
INSERT INTO public.services (name, category, sort_order) VALUES
  ('Briefing',                              'PROJETO',      1),
  ('Modelo 3D',                             'PROJETO',      2),
  ('Planta de Levantamento',                'PROJETO',      3),
  ('Planta de Layout',                      'PROJETO',      4),
  ('Planta de Obra',                        'PROJETO',      5),
  ('Planta Proposta',                       'PROJETO',      6),
  ('Planta de Revestimentos',               'PROJETO',      7),
  ('Planta de Tintas',                      'PROJETO',      8),
  ('Planta de Paginação de Piso e Parede',  'PROJETO',      9),
  ('Planta de Pontos Elétricos',            'PROJETO',     10),
  ('Planta de Forro e Iluminação',          'PROJETO',     11),
  ('Planta de Circuitos de Iluminação',     'PROJETO',     12),
  ('Planta de Pontos Hidráulicos',          'PROJETO',     13),
  ('Detalhamento de Marcenaria',            'PROJETO',     14),
  ('Detalhamento de Marmoraria',            'PROJETO',     15);

-- Categoria CONSULTORIA (5 itens)
INSERT INTO public.services (name, category, sort_order) VALUES
  ('Quantitativos de materiais',                              'CONSULTORIA',  1),
  ('Planilha de tintas e texturas',                           'CONSULTORIA',  2),
  ('Lista de orçamentos com lojas parceiras',                 'CONSULTORIA',  3),
  ('Lista de aquisições de compras complementares',           'CONSULTORIA',  4),
  ('Solicitações de orçamentos junto a fornecedores',         'CONSULTORIA',  5);
