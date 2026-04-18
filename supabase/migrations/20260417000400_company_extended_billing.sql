-- Campos adicionais da empresa (endereço, logo, contato)
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS website text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS logo_url text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS address_zip text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS address_street text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS address_number text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS address_neighborhood text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS address_city text;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS address_state text;

-- Tabela de assinaturas (billing da plataforma Prumum)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  asaas_customer_id text,
  asaas_subscription_id text,
  plan public.company_plan NOT NULL DEFAULT 'pilot',
  status text NOT NULL DEFAULT 'active',
  billing_type text, -- 'BOLETO', 'CREDIT_CARD', 'PIX'
  value numeric(10,2),
  next_due_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_company ON public.subscriptions(company_id);

-- Tabela de pagamentos/histórico
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  subscription_id uuid REFERENCES public.subscriptions(id),
  asaas_payment_id text,
  status text NOT NULL DEFAULT 'PENDING', -- PENDING, CONFIRMED, RECEIVED, OVERDUE, REFUNDED
  billing_type text,
  value numeric(10,2) NOT NULL,
  net_value numeric(10,2),
  due_date date,
  payment_date date,
  invoice_url text,
  bank_slip_url text,
  pix_qr_code text,
  pix_copy_paste text,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_company ON public.payments(company_id);
CREATE INDEX IF NOT EXISTS idx_payments_subscription ON public.payments(subscription_id);

-- RLS
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "team_subscriptions_all" ON public.subscriptions
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

CREATE POLICY "team_payments_all" ON public.payments
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

-- Triggers
CREATE TRIGGER set_updated_at_subscriptions
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_updated_at_payments
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
