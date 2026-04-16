-- Campos obrigatórios do piloto:
--   clients.birthday  → data de aniversário do cliente (dado pessoal)
--   projects.address   → endereço da obra (1 por projeto, não por cliente)
alter table public.clients add column if not exists birthday date;
alter table public.projects add column if not exists address text;
