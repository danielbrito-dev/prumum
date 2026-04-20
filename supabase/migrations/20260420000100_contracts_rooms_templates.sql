-- Cômodos do projeto (subcadastro)
CREATE TABLE IF NOT EXISTS public.project_rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  name text NOT NULL,
  description text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_project_rooms_project ON public.project_rooms(project_id);

-- Templates de contrato (configurados pelo escritório)
CREATE TABLE IF NOT EXISTS public.contract_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  name text NOT NULL,
  content text NOT NULL, -- texto com variáveis tipo [nome_cliente], [cpf], etc.
  is_default boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active', -- active, archived
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contract_templates_company ON public.contract_templates(company_id);

-- Contratos gerados
CREATE TABLE IF NOT EXISTS public.contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  project_id uuid NOT NULL REFERENCES public.projects(id),
  client_id uuid NOT NULL REFERENCES public.clients(id),
  template_id uuid REFERENCES public.contract_templates(id),
  title text NOT NULL,
  content text NOT NULL, -- conteúdo final com variáveis substituídas
  status text NOT NULL DEFAULT 'draft', -- draft, sent, signed, cancelled
  value numeric(12,2),
  -- Campos pra assinatura digital futura
  signature_provider text, -- 'docusign', 'clicksign', 'autentique', etc.
  signature_external_id text,
  signature_status text, -- 'pending', 'signed', 'declined', 'expired'
  signature_url text,
  signed_at timestamptz,
  sent_at timestamptz,
  created_by_user_id uuid REFERENCES public.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contracts_company ON public.contracts(company_id);
CREATE INDEX IF NOT EXISTS idx_contracts_project ON public.contracts(project_id);
CREATE INDEX IF NOT EXISTS idx_contracts_client ON public.contracts(client_id);

-- RLS
ALTER TABLE public.project_rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contract_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "team_project_rooms_all" ON public.project_rooms
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

CREATE POLICY "team_contract_templates_all" ON public.contract_templates
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

CREATE POLICY "team_contracts_all" ON public.contracts
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

-- Cliente pode ler contratos do seu projeto
CREATE POLICY "client_reads_own_contracts" ON public.contracts
  FOR SELECT USING (
    client_id IN (SELECT public.current_user_client_ids())
  );

-- Triggers
CREATE TRIGGER set_updated_at_project_rooms
  BEFORE UPDATE ON public.project_rooms FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_updated_at_contract_templates
  BEFORE UPDATE ON public.contract_templates FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER set_updated_at_contracts
  BEFORE UPDATE ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Audit
CREATE TRIGGER audit_contracts
  AFTER UPDATE OR DELETE ON public.contracts FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();
