-- Adiciona campo label em invites e client_access para identificar quem é o convidado
-- Ex: "Esposa", "Marido", "Sócia" — ajuda o escritório a saber quem recebeu o convite

ALTER TABLE public.invites ADD COLUMN IF NOT EXISTS label text;
ALTER TABLE public.client_access ADD COLUMN IF NOT EXISTS label text;
