-- Adiciona 'free' ao enum company_plan e atualiza default para novos cadastros.
ALTER TYPE public.company_plan ADD VALUE IF NOT EXISTS 'free';

-- Atualiza default da coluna plan em companies para 'free'
ALTER TABLE public.companies ALTER COLUMN plan SET DEFAULT 'free';
