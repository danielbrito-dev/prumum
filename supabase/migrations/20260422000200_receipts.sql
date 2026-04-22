-- Recibos de pagamento
CREATE TABLE IF NOT EXISTS public.receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  installment_id uuid REFERENCES public.contract_installments(id) ON DELETE SET NULL,
  contract_id uuid REFERENCES public.contracts(id) ON DELETE SET NULL,
  number integer NOT NULL, -- número sequencial por empresa (recibo nº 1, 2, 3...)
  payer_name text NOT NULL,
  payer_document text,
  amount numeric(12,2) NOT NULL,
  reference text, -- ex: "Sinal do contrato X"
  payment_method text,
  notes text,
  emitted_at date NOT NULL DEFAULT CURRENT_DATE,
  created_by_user_id uuid REFERENCES public.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, number)
);

CREATE INDEX IF NOT EXISTS idx_receipts_company ON public.receipts(company_id);
CREATE INDEX IF NOT EXISTS idx_receipts_installment ON public.receipts(installment_id);
CREATE INDEX IF NOT EXISTS idx_receipts_contract ON public.receipts(contract_id);

ALTER TABLE public.receipts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "team_receipts_all" ON public.receipts;
CREATE POLICY "team_receipts_all" ON public.receipts
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

DROP TRIGGER IF EXISTS set_updated_at_receipts ON public.receipts;
CREATE TRIGGER set_updated_at_receipts
  BEFORE UPDATE ON public.receipts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
