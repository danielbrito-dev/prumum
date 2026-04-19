-- Flag na company para notificar cliente por email quando item com visibility=client é adicionado
ALTER TABLE public.companies ADD COLUMN IF NOT EXISTS notify_client_on_new_item boolean NOT NULL DEFAULT false;
