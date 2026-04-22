# Fluxo de Acesso, Equipe, Config e Portal Cliente — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar aceitar convite, gestão de equipe, configurações da empresa, convite de cliente e portal read-only do cliente.

**Architecture:** 5 blocos sequenciais — backend primeiro (migration, email service, novos procedures), depois frontend feature por feature. Cada bloco produz código funcional e testável.

**Tech Stack:** Next.js 16, tRPC 11, Supabase (Postgres + Auth + Storage), Resend (email), Tailwind v4 tokens.

---

## Bloco A — Backend: Migration + Email Service

### Task A1: Migration — adicionar `manager` ao enum membership_role

**Files:**
- Create: `supabase/migrations/20260416000900_add_manager_role.sql`

- [ ] **Step 1: Criar migration**

```sql
ALTER TYPE public.membership_role ADD VALUE 'manager';
```

- [ ] **Step 2: Executar migration via pg**

Usar o mesmo padrão: `vercel env pull .env.db`, extrair `POSTGRES_URL_NON_POOLING`, executar via `node` + `pg`.

- [ ] **Step 3: Atualizar tipo MembershipRole em @prumum/db**

Arquivo: `packages/db/src/types.ts`
Alterar:
```typescript
export type MembershipRole = 'owner' | 'admin' | 'member';
```
Para:
```typescript
export type MembershipRole = 'owner' | 'admin' | 'manager' | 'member';
```

- [ ] **Step 4: Atualizar zod enum no memberships.router.ts**

Arquivo: `apps/api/src/trpc/routers/memberships.router.ts`
Alterar linha 6:
```typescript
const roleEnum = z.enum(['owner', 'admin', 'manager', 'member']);
```

- [ ] **Step 5: Atualizar zod enum no invites.router.ts**

Arquivo: `apps/api/src/trpc/routers/invites.router.ts`
Alterar `createTeamInviteInput.role`:
```typescript
role: z.enum(['admin', 'manager', 'member']),
```

- [ ] **Step 6: Typecheck**

```bash
pnpm --filter @prumum/api exec tsc --noEmit
pnpm --filter @prumum/web exec tsc --noEmit
```

---

### Task A2: Instalar Resend e criar serviço de email

**Files:**
- Create: `apps/api/src/services/email.service.ts`

- [ ] **Step 1: Instalar resend**

```bash
cd apps/api && pnpm add resend
```

- [ ] **Step 2: Criar serviço de email**

Arquivo: `apps/api/src/services/email.service.ts`

```typescript
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = 'Prumum <noreply@prumum.com>';

export async function sendTeamInviteEmail(params: {
  to: string;
  companyName: string;
  inviterName: string;
  role: string;
  acceptUrl: string;
}) {
  const roleLabel: Record<string, string> = {
    admin: 'Administrador',
    manager: 'Gerente',
    member: 'Membro',
  };

  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `${params.companyName} te convidou para a equipe no Prumum`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 520px; margin: 0 auto; padding: 40px 24px;">
        <p style="font-size: 15px; color: #1F2937; line-height: 1.6;">
          <strong>${params.inviterName}</strong> convidou você para fazer parte da equipe de
          <strong>${params.companyName}</strong> no Prumum como <strong>${roleLabel[params.role] ?? params.role}</strong>.
        </p>
        <a href="${params.acceptUrl}"
           style="display: inline-block; margin-top: 24px; padding: 12px 28px; background: #2F3A4A; color: #fff; text-decoration: none; border-radius: 8px; font-size: 14px; font-weight: 600;">
          Aceitar convite
        </a>
        <p style="margin-top: 32px; font-size: 12px; color: #98A2B3;">
          Se você não esperava este convite, ignore este e-mail.
        </p>
      </div>
    `,
  });
}

export async function sendClientInviteEmail(params: {
  to: string;
  companyName: string;
  clientName: string;
  acceptUrl: string;
}) {
  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `${params.companyName} preparou um espaço exclusivo para você`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 520px; margin: 0 auto; padding: 40px 24px;">
        <h1 style="font-size: 22px; color: #1F2937; margin: 0 0 16px;">
          Bem-vindo ao seu portal de acompanhamento
        </h1>
        <p style="font-size: 15px; color: #475467; line-height: 1.6;">
          O escritório <strong>${params.companyName}</strong> preparou um portal exclusivo
          para você acompanhar seu projeto de perto.
        </p>
        <p style="font-size: 15px; color: #475467; line-height: 1.6; margin-top: 12px;">
          No portal você pode ver:
        </p>
        <ul style="font-size: 14px; color: #475467; line-height: 1.8; padding-left: 20px;">
          <li>Fotos e imagens da obra</li>
          <li>Entregas de materiais e documentos</li>
          <li>Diário do projeto com atualizações</li>
          <li>Listas de compras e especificações</li>
          <li>Manuais e orientações</li>
        </ul>
        <a href="${params.acceptUrl}"
           style="display: inline-block; margin-top: 24px; padding: 14px 32px; background: #C46A4A; color: #fff; text-decoration: none; border-radius: 8px; font-size: 15px; font-weight: 600;">
          Acessar meu portal
        </a>
        <p style="margin-top: 40px; font-size: 12px; color: #98A2B3; border-top: 1px solid #E5E7EB; padding-top: 20px;">
          Enviado por ${params.companyName} via <strong>Prumum</strong><br/>
          Se você não esperava este e-mail, ignore-o.
        </p>
      </div>
    `,
  });
}
```

- [ ] **Step 3: Typecheck**

```bash
pnpm --filter @prumum/api exec tsc --noEmit
```

---

### Task A3: Integrar envio de email nos invites.router.ts

**Files:**
- Modify: `apps/api/src/trpc/routers/invites.router.ts`

- [ ] **Step 1: Importar serviço de email**

No topo do arquivo, adicionar:
```typescript
import { sendTeamInviteEmail, sendClientInviteEmail } from '../../services/email.service';
```

- [ ] **Step 2: Enviar email no createTeam**

Após o `return` ser construído (antes de retornar), buscar dados necessários e enviar:

```typescript
// Dentro de createTeam, após obter data.id e webUrl, antes do return:
// Buscar nome do inviter e da company pra usar no email
const { data: company } = await ctx.supabase
  .from('companies').select('name').eq('id', input.companyId).single();
const { data: inviter } = await ctx.supabase
  .from('users').select('name').eq('id', ctx.user.id).single();

const url = `${webUrl}/aceitar/${raw}`;

// Fire-and-forget (não bloqueia o response)
sendTeamInviteEmail({
  to: input.email,
  companyName: company?.name ?? 'Sua empresa',
  inviterName: inviter?.name ?? 'Um administrador',
  role: input.role,
  acceptUrl: url,
}).catch(console.error);

return { id: data.id, url, expiresAt: data.expires_at };
```

- [ ] **Step 3: Enviar email no createClient**

Mesmo padrão, adaptado para client:

```typescript
// Dentro de createClient, após obter data.id e webUrl, antes do return:
const { data: company } = await ctx.supabase
  .from('companies').select('name').eq('id', input.companyId).single();
const { data: client } = await ctx.supabase
  .from('clients').select('name').eq('id', input.clientId).single();

const url = `${webUrl}/aceitar/${raw}`;

sendClientInviteEmail({
  to: input.email,
  companyName: company?.name ?? 'Seu escritório',
  clientName: client?.name ?? '',
  acceptUrl: url,
}).catch(console.error);

return { id: data.id, url, expiresAt: data.expires_at };
```

- [ ] **Step 4: Typecheck**

```bash
pnpm --filter @prumum/api exec tsc --noEmit
```

---

### Task A4: Novo procedure clients.listAccess

**Files:**
- Modify: `apps/api/src/trpc/routers/clients.router.ts`

- [ ] **Step 1: Adicionar procedure listAccess**

```typescript
listAccess: authedProcedure
  .input(z.object({ clientId: z.string().uuid(), companyId: z.string().uuid() }))
  .query(async ({ ctx, input }) => {
    await requireCompanyRole(ctx.supabase, input.companyId);

    // Acessos ativos/revogados
    const { data: accesses } = await ctx.supabase
      .from('client_access')
      .select('id, status, created_at, user:users(id, name, email)')
      .eq('client_id', input.clientId)
      .eq('company_id', input.companyId)
      .order('created_at', { ascending: false });

    // Convites pendentes deste client
    const { data: invites } = await ctx.supabase
      .from('invites')
      .select('id, email, status, created_at, expires_at')
      .eq('company_id', input.companyId)
      .eq('client_id', input.clientId)
      .eq('kind', 'client')
      .order('created_at', { ascending: false });

    return {
      accesses: accesses ?? [],
      invites: invites ?? [],
    };
  }),
```

- [ ] **Step 2: Typecheck**

```bash
pnpm --filter @prumum/api exec tsc --noEmit
```

---

### Task A5: Novos procedures no clientPortal router

**Files:**
- Modify: `apps/api/src/trpc/routers/client-portal.router.ts`

- [ ] **Step 1: Adicionar procedure helper para validar acesso + projeto**

```typescript
async function ensureProjectAccess(
  supabase: any,
  userId: string,
  projectId: string,
) {
  // Busca client_access ativo do user → client → projeto
  const { data: accesses } = await supabase
    .from('client_access')
    .select('client_id, client:clients(id)')
    .eq('user_id', userId)
    .eq('status', 'active');

  if (!accesses || accesses.length === 0) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Sem acesso.' });
  }

  const clientIds = accesses.map((a: any) => a.client_id);

  const { data: project } = await supabase
    .from('projects')
    .select('id, client_id')
    .eq('id', projectId)
    .in('client_id', clientIds)
    .single();

  if (!project) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Sem acesso a este projeto.' });
  }

  return project;
}
```

- [ ] **Step 2: Adicionar procedures de seção**

```typescript
clientDeliveries: authedProcedure
  .input(z.object({ projectId: z.string().uuid() }))
  .query(async ({ ctx, input }) => {
    const project = await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
    const { data } = await ctx.supabase
      .from('project_delivery_items')
      .select('id, title, description, category, content_type, created_at')
      .eq('project_id', input.projectId)
      .eq('visibility', 'client')
      .order('created_at', { ascending: false });
    return data ?? [];
  }),

clientImages: authedProcedure
  .input(z.object({ projectId: z.string().uuid() }))
  .query(async ({ ctx, input }) => {
    await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
    const { data } = await ctx.supabase
      .from('project_image_items')
      .select('id, title, description, category, content_type, created_at')
      .eq('project_id', input.projectId)
      .eq('visibility', 'client')
      .order('created_at', { ascending: false });
    return data ?? [];
  }),

clientShopping: authedProcedure
  .input(z.object({ projectId: z.string().uuid() }))
  .query(async ({ ctx, input }) => {
    await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
    const { data } = await ctx.supabase
      .from('project_shopping_items')
      .select('id, title, description, category, content_type, created_at')
      .eq('project_id', input.projectId)
      .eq('visibility', 'client')
      .order('created_at', { ascending: false });
    return data ?? [];
  }),

clientJournal: authedProcedure
  .input(z.object({ projectId: z.string().uuid() }))
  .query(async ({ ctx, input }) => {
    await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
    const { data } = await ctx.supabase
      .from('project_journal_entries')
      .select('id, title, content, entry_date, created_at')
      .eq('project_id', input.projectId)
      .eq('visibility', 'client')
      .order('entry_date', { ascending: false });
    return data ?? [];
  }),

clientGuide: authedProcedure
  .input(z.object({
    projectId: z.string().uuid(),
    guideType: z.enum(['client_manual', 'construction_manual']),
  }))
  .query(async ({ ctx, input }) => {
    await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
    const { data } = await ctx.supabase
      .from('project_client_guides')
      .select('id, title, content, guide_type, created_at, updated_at')
      .eq('project_id', input.projectId)
      .eq('guide_type', input.guideType)
      .eq('visibility', 'client')
      .maybeSingle();
    return data;
  }),

clientDeliveryAssets: authedProcedure
  .input(z.object({ deliveryItemId: z.string().uuid(), projectId: z.string().uuid() }))
  .query(async ({ ctx, input }) => {
    await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
    const { data } = await ctx.supabase
      .from('project_delivery_assets')
      .select('id, asset_type, storage_path, external_url, created_at')
      .eq('delivery_item_id', input.deliveryItemId)
      .order('created_at', { ascending: true });
    return data ?? [];
  }),

clientImageAssets: authedProcedure
  .input(z.object({ imageItemId: z.string().uuid(), projectId: z.string().uuid() }))
  .query(async ({ ctx, input }) => {
    await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
    const { data } = await ctx.supabase
      .from('project_image_assets')
      .select('id, asset_type, storage_path, external_url, created_at')
      .eq('image_item_id', input.imageItemId)
      .order('created_at', { ascending: true });
    return data ?? [];
  }),

clientShoppingAssets: authedProcedure
  .input(z.object({ shoppingItemId: z.string().uuid(), projectId: z.string().uuid() }))
  .query(async ({ ctx, input }) => {
    await ensureProjectAccess(ctx.supabase, ctx.user.id, input.projectId);
    const { data } = await ctx.supabase
      .from('project_shopping_assets')
      .select('id, asset_type, storage_path, external_url, created_at')
      .eq('shopping_item_id', input.shoppingItemId)
      .order('created_at', { ascending: true });
    return data ?? [];
  }),

clientSignedUrl: authedProcedure
  .input(z.object({ storagePath: z.string() }))
  .query(async ({ ctx, input }) => {
    const { data, error } = await ctx.supabase.storage
      .from('project-files')
      .createSignedUrl(input.storagePath, 3600);
    if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
    return { url: data.signedUrl };
  }),
```

- [ ] **Step 3: Typecheck**

```bash
pnpm --filter @prumum/api exec tsc --noEmit
```

---

## Bloco B — Frontend: Aceitar Convite

### Task B1: Página `/aceitar/[token]`

**Files:**
- Create: `apps/web/src/app/aceitar/[token]/page.tsx`
- Create: `apps/web/src/app/aceitar/[token]/accept-form.tsx`

Layout split-screen: esquerda editorial (dados do convite), direita form dinâmico (login ou signup conforme e-mail já existe).

Fluxo: `preview(token)` → mostrar dados → form submit → `signUp` ou `signIn` → `accept(token)` → redirect.

---

## Bloco C — Frontend: Equipe + Convites

### Task C1: Página `/painel/equipe`

**Files:**
- Create: `apps/web/src/app/painel/equipe/page.tsx`

Lista de membros com badges de papel coloridos, ações de alterar papel (Select) e revogar (modal).

### Task C2: Página `/painel/equipe/convites`

**Files:**
- Create: `apps/web/src/app/painel/equipe/convites/page.tsx`

Lista de convites com badges de status, ações reenviar/cancelar.

### Task C3: Página `/painel/equipe/convites/novo`

**Files:**
- Create: `apps/web/src/app/painel/equipe/convites/novo/page.tsx`

Form: email + papel (Select) + enviar.

---

## Bloco D — Frontend: Configurações + Acesso do Cliente

### Task D1: Página `/painel/configuracoes`

**Files:**
- Create: `apps/web/src/app/painel/configuracoes/page.tsx`

Form com nome, CNPJ, telefone. Owner edita, outros veem read-only.

### Task D2: Seção "Acesso ao portal" na edição do cliente

**Files:**
- Modify: `apps/web/src/app/painel/clientes/[id]/editar/page.tsx`

Seção abaixo do form com: lista de acessos ativos, convites pendentes, botão "Convidar pessoa".

---

## Bloco E — Frontend: Portal do Cliente

### Task E1: Home do cliente `/cliente/page.tsx`

Lista projetos do cliente via `clientPortal.myClients` + `clientPortal.client`.

### Task E2: Páginas de seção `/cliente/[projectId]/*`

Read-only: entregas, diário (timeline), imagens (galeria), compras, manual, obra. Todas usando procedures `clientPortal.client*`.

---

## Bloco F — Deploy

### Task F1: Build + Deploy

- Build API + Web
- Deploy API (Vercel prumum-api) 
- Deploy Web (Vercel prumum-web)
- Restart dev server local
