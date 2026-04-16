-- Campos obrigatórios do piloto:
--   clients.birthday         → data de aniversário (dado pessoal)
--   clients.billing_address  → endereço de cobrança do cliente
--   projects.address         → endereço da obra (1 por projeto)
alter table public.clients add column if not exists birthday date;
alter table public.clients add column if not exists billing_address text;
alter table public.projects add column if not exists address text;
