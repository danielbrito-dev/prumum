-- Campos obrigatórios do piloto — endereços estruturados pra relatórios.
--
-- clients: dados pessoais + endereço de cobrança (billing_*)
-- projects: endereço da obra (address_*)

alter table public.clients add column if not exists birthday date;
alter table public.clients add column if not exists billing_zip text;
alter table public.clients add column if not exists billing_street text;
alter table public.clients add column if not exists billing_number text;
alter table public.clients add column if not exists billing_neighborhood text;
alter table public.clients add column if not exists billing_city text;
alter table public.clients add column if not exists billing_state text;

alter table public.projects add column if not exists address_zip text;
alter table public.projects add column if not exists address_street text;
alter table public.projects add column if not exists address_number text;
alter table public.projects add column if not exists address_neighborhood text;
alter table public.projects add column if not exists address_city text;
alter table public.projects add column if not exists address_state text;
