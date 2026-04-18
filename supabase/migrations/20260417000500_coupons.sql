-- Cupons de embaixadores

CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  owner_name text NOT NULL,
  owner_email text,
  owner_pix_key text,
  owner_company_id uuid REFERENCES public.companies(id),
  discount_percent integer NOT NULL DEFAULT 50,
  commission_percent integer NOT NULL DEFAULT 10,
  duration_months integer NOT NULL DEFAULT 12,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.coupon_usages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id uuid NOT NULL REFERENCES public.coupons(id),
  company_id uuid NOT NULL REFERENCES public.companies(id),
  applied_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id)
);

CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons(code);
CREATE INDEX IF NOT EXISTS idx_coupon_usages_coupon ON public.coupon_usages(coupon_id);
CREATE INDEX IF NOT EXISTS idx_coupon_usages_company ON public.coupon_usages(company_id);

-- Flag na company pra indicar embaixador (mensalidade grátis)
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS is_ambassador boolean NOT NULL DEFAULT false;
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS ambassador_coupon_id uuid REFERENCES public.coupons(id);

-- Triggers
CREATE TRIGGER set_updated_at_coupons
  BEFORE UPDATE ON public.coupons
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_updated_at_coupon_usages
  BEFORE UPDATE ON public.coupon_usages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- RLS
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usages ENABLE ROW LEVEL SECURITY;

-- Qualquer autenticado pode ler cupons (pra validar código)
CREATE POLICY "authenticated_reads_coupons" ON public.coupons
  FOR SELECT TO authenticated USING (true);

-- Equipe lê seus próprios usages
CREATE POLICY "team_reads_own_usages" ON public.coupon_usages
  FOR SELECT USING (company_id IN (SELECT public.current_user_company_ids()));

-- Equipe insere usage na própria company
CREATE POLICY "team_inserts_own_usage" ON public.coupon_usages
  FOR INSERT WITH CHECK (company_id IN (SELECT public.current_user_company_ids()));
