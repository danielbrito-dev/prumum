-- Campos de perfil do usuário
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS birthday date;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS address_zip text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS address_street text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS address_number text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS address_neighborhood text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS address_city text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS address_state text;
