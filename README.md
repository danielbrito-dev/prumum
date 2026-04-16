# Prumum

> Software de gestão para escritórios de arquitetura.
> _Seu escritório em prumo — do comercial ao financeiro._

Monorepo do Prumum: uma plataforma especializada para centralizar comercial, clientes, contratos, projetos e financeiro em um só lugar.

## Stack

- **pnpm** + **Turborepo** — monorepo com cache incremental
- **Next.js 16** (App Router, Turbopack, React 19) — `apps/web`
- **NestJS 11** + **tRPC 11** sobre Express — `apps/api`
- **Supabase** — Postgres + Auth + Storage (bucket)
- **Tailwind CSS v4** com design tokens do Prumum
- **Vercel** — dois projetos separados (web e api)

## Estrutura

```
prumum/
├── apps/
│   ├── web/                Next.js 16 (App Router)
│   │   └── src/
│   │       ├── app/
│   │       │   ├── (landing)   → /         home pública
│   │       │   ├── entrar/     → /entrar   login do escritório
│   │       │   ├── painel/     → /painel   área autenticada
│   │       │   ├── acesso/     → /acesso/[token]  entrada do cliente via link
│   │       │   └── cliente/    → /cliente  portal read-only do cliente
│   │       ├── lib/supabase/   SSR + browser clients
│   │       ├── lib/trpc/       tRPC react-query provider
│   │       └── proxy.ts        (Next 16 — antigo middleware)
│   └── api/                NestJS + tRPC
│       ├── src/
│       │   ├── bootstrap.ts        cria app Nest + monta tRPC
│       │   ├── main.ts             entry para `nest start` (dev local)
│       │   ├── supabase.ts         clients request / service-role
│       │   └── trpc/
│       │       ├── context.ts      sessão Supabase por request
│       │       ├── trpc.ts         procedures: public / authed / client
│       │       ├── app.router.ts   AppRouter (consumido em apps/web via tipo)
│       │       └── routers/        health, organizations, clients, projects, clientPortal
│       └── api/index.ts    entry Vercel (handler serverless)
├── packages/
│   ├── config/             design tokens (Tailwind v4) + tsconfig presets
│   ├── db/                 tipos do schema Supabase
│   └── ui/                 primitivas (Button, Input, Card, Badge, Label)
└── supabase/
    ├── config.toml
    └── migrations/         schema inicial + RLS + storage bucket
```

## Setup

### Pré-requisitos

- Node.js 24+ (`.nvmrc`)
- pnpm 10+
- Vercel CLI (`npm i -g vercel`)
- Supabase CLI (`npm i -g supabase`)

### Instalação

```bash
pnpm install
```

### Supabase

**Opção recomendada — Marketplace Vercel (auto-provisiona env vars):**

```bash
vercel integration add supabase
```

**Manual:**

1. Crie um projeto em https://supabase.com.
2. Link local:
   ```bash
   supabase link --project-ref <seu-ref>
   ```
3. Aplique as migrations:
   ```bash
   supabase db push
   ```
4. Gere os tipos TS atualizados:
   ```bash
   pnpm --filter @prumum/db types:generate
   ```

### Variáveis de ambiente

Copie os exemplos:

```bash
cp apps/web/.env.example apps/web/.env.local
cp apps/api/.env.example apps/api/.env.local
```

Preencha com os valores do projeto Supabase. **Não** commite `.env.local` (já está no `.gitignore`).

Com Vercel configurado, sincronize local:

```bash
cd apps/web && vercel env pull .env.local --yes
cd apps/api && vercel env pull .env.local --yes
```

### Rodando localmente

```bash
# tudo em paralelo (web em :3000, api em :4000)
pnpm dev

# ou individualmente
pnpm --filter @prumum/web dev
pnpm --filter @prumum/api dev
```

## Modelo de tenancy e acesso do cliente

- **Multi-tenant.** Cada escritório é uma `organization`. Isolamento via RLS com `organization_id`.
- **Escritório.** Usuários entram no Supabase Auth (email+senha) e pertencem a uma org via `organization_members`.
- **Cliente final.** Sem self-signup. O escritório cadastra o cliente e chama `projects.generateClientLink` — recebe uma URL `/acesso/<token>`. O token bruto **não é armazenado**, só o SHA-256.
- **Read-only.** O portal do cliente usa JWT custom com claim `prumum_client_project_id`. RLS limita o que ele vê a esse projeto específico e arquivos marcados como `visibility = 'client'`.

## Deploy na Vercel

Dois projetos separados — cada um aponta para seu diretório:

| Projeto           | Root Directory | Framework | URL (exemplo)          |
| ----------------- | -------------- | --------- | ---------------------- |
| `prumum-web`      | `apps/web`     | Next.js   | `app.prumum.com.br`    |
| `prumum-api`      | `apps/api`     | Other     | `api.prumum.com.br`    |

Na Vercel, cada projeto carrega seu próprio `vercel.json`. O `installCommand` roda `pnpm install` na raiz (resolve o workspace).

Depois de configurar os projetos:

```bash
cd apps/web && vercel link
cd apps/api && vercel link
```

Para deploy manual:

```bash
pnpm build
cd apps/web && vercel deploy --prod
cd apps/api && vercel deploy --prod
```

## Design System

Tokens vivem em `packages/config/src/tokens.css`. Tailwind v4 lê via `@theme`. **Sempre** usar `var(--token)` em vez de valores hex soltos.

Referências: `docs/ui/design-tokens.md`, `docs/ui/visual-identity.md`, `docs/ui/ui-design-principles.md`.

## Próximos passos

- [ ] Implementar validação do token em `/acesso/[token]` (hash match + emissão de JWT custom)
- [ ] Onboarding de organization + primeiro usuário
- [ ] CRUD completo de clientes e projetos na UI do painel
- [ ] Upload de arquivos para o bucket `project-files`
- [ ] Dashboard com indicadores operacionais
- [ ] Testes E2E do fluxo "escritório gera link → cliente acessa"
