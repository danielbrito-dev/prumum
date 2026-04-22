-- Título profissional do usuário (ex: "Arquiteto Responsável", "Designer de Interiores")
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS title text;
