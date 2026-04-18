-- Flag superadmin no user
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS is_superadmin boolean NOT NULL DEFAULT false;
