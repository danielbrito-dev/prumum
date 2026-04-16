# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Prumum** — SaaS de gestão para escritórios de arquitetura. Piloto rodando com um escritório real antes de abrir comercialmente. Produto, visão e tom de marca vivem em `docs/` — leia `docs/product-vision.md`, `docs/pilot-context.md`, `docs/branding.md`, `docs/ui/ui-design-principles.md` antes de tomar decisões de produto ou UI.

Idioma de trabalho: **português do Brasil** (código, commits, comentários, UI).

## Stack

- **pnpm 10** + **Turborepo** — monorepo, Node 24+
- **Next.js 16** (App Router, Turbopack, React 19) — `apps/web`
- **NestJS 11** + **tRPC 11** em Express — `apps/api`
- **Supabase** — Postgres + Auth + Storage (bucket `project-files`)
- **Tailwind CSS v4** (CSS-first, `@theme`) com tokens próprios
- **Vercel** — dois projetos separados (web e api)

## Commands

Raiz do monorepo, sempre via pnpm.

```bash
pnpm install                       # primeiro run, resolve workspaces

# desenvolvimento
pnpm dev                           # web + api em paralelo (Turbo)
pnpm --filter @prumum/web dev      # apenas Next  (:3000)
pnpm --filter @prumum/api dev      # apenas Nest  (:4000)

# build / typecheck / lint
pnpm build
pnpm typecheck
pnpm lint

# por app
pnpm --filter @prumum/web build
pnpm --filter @prumum/api build
pnpm --filter @prumum/web exec tsc --noEmit   # typecheck individual

# supabase
supabase link --project-ref <ref>  # primeira vez
supabase db push                   # aplica migrations em supabase/migrations/
pnpm --filter @prumum/db types:generate        # regenera @prumum/db após mudanças de schema

# vercel
vercel env pull apps/web/.env.local --yes
vercel env pull apps/api/.env.local --yes
```

Não há suíte de testes configurada ainda. Quando adicionar, documentar aqui.

## Arquitetura

### Fluxo tRPC end-to-end (o "big picture")

`apps/api` é a **única fonte** do `AppRouter`. `apps/web` importa **apenas o tipo** via `import type { AppRouter } from '@prumum/api/src/trpc/app.router'` — nenhum código do Nest entra no bundle do Next. O cliente tRPC-react-query em `apps/web/src/lib/trpc/provider.tsx` bate em `${NEXT_PUBLIC_API_URL}/trpc` mandando o `access_token` do Supabase no header `Authorization`.

No lado do servidor (`apps/api/src/trpc/context.ts`), esse token é usado para criar um cliente Supabase com a identidade do request — **RLS aplica automaticamente**. Procedures em `trpc.ts`:

- `publicProcedure` — sem auth
- `authedProcedure` — exige usuário Supabase Auth (qualquer perfil — equipe ou cliente)

Autorização contextual fina vive em `apps/api/src/trpc/authz.ts` (`requireCompanyRole(supabase, companyId, roles?)`). Não há mais procedure separado para cliente externo — `clientPortal` valida `client_access` por chamada.

### Multi-tenant + modelo de acesso (spec)

Spec canônica: **`docs/account-and-company-onboarding.md`** — leia antes de mexer no bloco user/company.

Entidades principais:

- **`users`** — perfil em `public.users` espelhando `auth.users` (trigger sincroniza no signup)
- **`companies`** — workspace tenant (status: trial/active/inactive/suspended/cancelled, plan)
- **`memberships`** — vínculo user×company de equipe (role: owner/admin/member, status: pending/active/revoked)
- **`invites`** — convite por e-mail; `kind=team` (com role) ou `kind=client` (com client_id). Token armazenado como SHA-256.
- **`clients`** — cliente de negócio (sem login obrigatório)
- **`client_access`** — vínculo user×client para login externo restrito (role `client_viewer`)

RLS helpers (definidos em `supabase/migrations/20260416000000_init_schema.sql`):
- `current_user_company_ids()` — companies onde user tem membership ativo
- `current_user_role_in(company uuid)` — role na company (ou null)
- `current_user_client_ids()` — clients onde user tem client_access ativo

**Padrão para tabela nova:** `company_id` not null + RLS `using (company_id in (select public.current_user_company_ids()))`. Se cliente_viewer deve ver, adicionar policy separada via `current_user_client_ids()`.

Fluxos canônicos (spec seção 5):
1. **Onboarding:** `supabase.auth.signUp` → `trpc.auth.createCompany` (cria company + membership owner via service_role)
2. **Convite equipe:** `trpc.invites.createTeam` → URL `/aceitar/[token]` → `trpc.invites.accept`
3. **Acesso cliente:** `trpc.invites.createClient(clientId)` → mesma URL → `accept` cria `client_access`
4. **Múltiplos vínculos:** UI deve oferecer switcher entre companies (member) ou portais (client_viewer)

### NestJS rodando na Vercel

NestJS exige Express/Fastify — incompatível com o pattern "Web Request/Response" que a Vercel costuma recomendar. Padrão usado aqui:

- `apps/api/src/bootstrap.ts` — cria app Nest sobre Express e monta tRPC em `/trpc`. **Reusada por dev local e pelo handler Vercel.**
- `apps/api/src/main.ts` — chama `bootstrap()` e `server.listen(port)` (só dev local).
- `apps/api/api/index.ts` — handler serverless que chama `bootstrap()` com cache em escopo de módulo (`serverPromise`). Fluid Compute reaproveita a instância entre invocações.
- `apps/api/vercel.json` — rewrite `/(.*)` → `/api/index`.

Cold start inicial ~1-2s. Se virar problema, migrar rotas hot pra route handlers do Next e manter Nest apenas para workers/crons.

### Design tokens (Tailwind v4)

Fonte de verdade: `docs/ui/design-tokens.md`. Implementados em `packages/config/src/tokens.css` via Tailwind v4 `@theme`. `apps/web/src/app/globals.css` faz `@import '@prumum/config/tokens.css'`.

**Regra dura:** em JSX/CSS, sempre `var(--color-text-primary)`, nunca `#1F2937`. Componentes em `@prumum/ui` só usam tokens.

Tipografia: **Inter** (UI) + **Manrope** (display/branding), ambos via `next/font/google` em `apps/web/src/app/layout.tsx`.

### Segmentos do App Router

- `(marketing)` — `/`, `/produto`, `/para-quem-e`, `/sobre`, `/contato`, `/politica-de-privacidade`, `/termos-de-uso` (todas estáticas)
- `/entrar`, `/recuperar-senha`, `/redefinir-senha` — fluxos de auth (split-screen layout)
- `/cadastro` (TODO) — signup
- `/onboarding/empresa` (TODO) — criar primeira company após signup
- `/aceitar/[token]` (TODO) — aceitar invite (equipe ou cliente)
- `/painel/*` — área autenticada do escritório. Layout faz guard via `createServerSupabase().auth.getUser()` (defesa em profundidade junto com redirect no `proxy.ts`).
- `/cliente/*` — portal read-only do cliente. Auth via `client_access` lookup.
- `/acesso/[token]` — **OBSOLETO** após refactor da spec; a substituir por redirect pra `/aceitar/[token]`.

### Supabase SSR + proxy

Next 16 renomeou `middleware.ts` → `proxy.ts`. O nosso (`apps/web/src/proxy.ts`) **refresha a sessão Supabase em toda request** e protege `/painel/*`. Em Next 16, `cookies()` é async — `createServerSupabase()` em `src/lib/supabase/server.ts` também é async. Sempre `await cookies()` e `await createServerSupabase()`.

### Workspaces e imports

- `@prumum/config` — tokens CSS, tsconfig presets. Precisa estar em `dependencies` de qualquer app que importe `tokens.css`, senão o resolver do Tailwind não acha.
- `@prumum/db` — tipos gerados pelo Supabase (`src/types.ts` é placeholder manual até rodar `supabase gen types`).
- `@prumum/ui` — primitivas (`Button`, `Input`, `Card*`, `Badge`, `Label`). Só forwardRefs + tokens.
- `@prumum/api` — NestJS. **Apenas o tipo** `AppRouter` é importado pelo web.

`apps/api` usa tsconfig com `moduleResolution: NodeNext` (Nest precisa de decorators). Imports entre packages **precisam de `.js` extension** nos arquivos de fronteira (ex: `packages/db/src/index.ts` reexporta via `'./types.js'`).

`apps/web/next.config.ts` lista `['@prumum/ui', '@prumum/db', '@prumum/config']` em `transpilePackages`.

## Convenções

- Sempre apresentar tradeoffs curtos antes de decisões arquiteturais de alto custo-de-reversão — o usuário aprovou explicitamente esse estilo ("A, sim").
- **Não** adicionar fallbacks defensivos desnecessários; confiar em guarantees do Nest/Next/Supabase. Validar só na fronteira (inputs tRPC via Zod).
- Ao criar tabela nova em `supabase/migrations/`: adicionar `company_id` + RLS no mesmo arquivo; seguir o padrão das policies existentes (helpers `current_user_company_ids()` e `current_user_client_ids()`).
- Ao criar router tRPC: nomear `xxx.router.ts`, registrar em `app.router.ts`, usar `authedProcedure` + `requireCompanyRole(...)` de `authz.ts` para autorização contextual.
- Componentes do `@prumum/ui` devem ser stateless forwardRefs; nada de effects/hooks complicados ali.

## Observações importantes

- **Vercel CLI** está instalada globalmente na máquina do usuário (v50+). Conta pessoal não pode ser scope em modo não-interativo — usar `--scope devlabapp`.
- **NestJS na Vercel exige bundling com esbuild.** O NFT (Node File Tracer) não rastreia o DI dinâmico do Nest e deixa arquivos fora. Padrão: `apps/api/package.json` script `build` faz `nest build && esbuild src/bootstrap.ts --bundle ... --outfile=dist/bundle.cjs`. Handler em `apps/api/api/index.js` (JS, não TS) faz `require('../dist/bundle.cjs')` no top-level. `vercel.json` aponta `includeFiles: "dist/bundle.cjs"`.
- **Deploy do api:** rode `vercel deploy --prod --yes --scope devlabapp` da raiz do monorepo com `VERCEL_PROJECT_ID=<api> VERCEL_ORG_ID=<team>` exportadas (não dá pra ter dois `.vercel/` no monorepo root, então o do web fica lá e o do api é overridado por env vars).
- **Integração Supabase via Marketplace Vercel** foi configurada — env vars do Supabase já estão setadas nos dois projetos.
- A pasta `docs/` não é gerada — é a **fonte** de direção de produto e marca, mantida manualmente. Nunca apagar/reescrever sem pedir.
- `packages/db/src/types.ts` é manual (sem intersection types — confunde inferência do PostgrestJs v2). Depois do primeiro `supabase db push`, rodar `pnpm --filter @prumum/db types:generate` — isso cria `types.generated.ts`, e aí podemos mover `src/index.ts` para reexportar de lá.
