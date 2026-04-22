# Sprint 1 — Catalogo de Servicos + Parcelas + Automacao Contrato→Projeto

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Catálogo de serviços do escritório (sistema + customizável), contas a receber por contrato com parcelas, e automação contrato assinado → projeto ativo.

**Architecture:** 2 novas tabelas (`services`, `contract_installments`) + 2 novos routers tRPC + 1 modificação no router existente (`contracts.update`) + 2 novas seções de frontend (tab Serviços nas configurações, seção Parcelas no contrato). Migration com seed de 20 serviços padrão do sistema.

**Tech Stack:** Supabase (Postgres + RLS), tRPC 11 (NestJS), React 19 (Next.js 16), Tailwind v4, @prumum/ui

---

## File Structure

### New files
- `supabase/migrations/20260420000300_services_and_installments.sql` — migration + RLS + seed
- `apps/api/src/trpc/routers/services.router.ts` — CRUD catálogo de serviços
- `apps/api/src/trpc/routers/contract-installments.router.ts` — CRUD parcelas

### Modified files
- `packages/db/src/types.ts` — adicionar tipos services + contract_installments
- `apps/api/src/trpc/app.router.ts` — registrar 2 novos routers
- `apps/api/src/trpc/routers/contracts.router.ts` — automação status signed→project active
- `apps/web/src/app/painel/configuracoes/page.tsx` — tab Serviços
- `apps/web/src/app/painel/projetos/[id]/contratos/page.tsx` — seção Parcelas no ContractView

---

## Task 1: Migration — tabelas services e contract_installments

**Files:**
- Create: `supabase/migrations/20260420000300_services_and_installments.sql`

- [ ] **Step 1: Criar migration**

```sql
-- Catálogo de serviços (sistema + empresa)
CREATE TABLE IF NOT EXISTS public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES public.companies(id),
  name text NOT NULL,
  description text,
  category text,
  default_price numeric(12,2),
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_services_company ON public.services(company_id);

-- RLS
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "team_services_all" ON public.services
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

CREATE POLICY "anyone_reads_system_services" ON public.services
  FOR SELECT USING (company_id IS NULL);

-- Trigger
CREATE TRIGGER set_updated_at_services
  BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Parcelas / contas a receber do contrato
CREATE TABLE IF NOT EXISTS public.contract_installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id uuid NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES public.companies(id),
  description text NOT NULL,
  value numeric(12,2) NOT NULL,
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  paid_at date,
  payment_method text,
  notes text,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_contract_installments_contract ON public.contract_installments(contract_id);
CREATE INDEX IF NOT EXISTS idx_contract_installments_company ON public.contract_installments(company_id);

-- RLS
ALTER TABLE public.contract_installments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "team_installments_all" ON public.contract_installments
  FOR ALL USING (company_id IN (SELECT public.current_user_company_ids()));

-- Trigger
CREATE TRIGGER set_updated_at_contract_installments
  BEFORE UPDATE ON public.contract_installments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Audit
CREATE TRIGGER audit_contract_installments
  AFTER UPDATE OR DELETE ON public.contract_installments FOR EACH ROW EXECUTE FUNCTION public.audit_trigger_fn();

-- Seed: serviços padrão do sistema (company_id NULL)
INSERT INTO public.services (company_id, name, category, sort_order) VALUES
  (NULL, 'Briefing', 'PROJETO', 1),
  (NULL, 'Modelo 3D (Caderno de perspectivas e Tour 360)', 'PROJETO', 2),
  (NULL, 'Planta de Levantamento', 'PROJETO', 3),
  (NULL, 'Planta de Layout', 'PROJETO', 4),
  (NULL, 'Planta de Obra', 'PROJETO', 5),
  (NULL, 'Planta Proposta', 'PROJETO', 6),
  (NULL, 'Planta de Revestimentos', 'PROJETO', 7),
  (NULL, 'Planta de Tintas', 'PROJETO', 8),
  (NULL, 'Planta de Paginação de Piso e Parede', 'PROJETO', 9),
  (NULL, 'Planta de Pontos Elétricos', 'PROJETO', 10),
  (NULL, 'Planta de Forro e Iluminação', 'PROJETO', 11),
  (NULL, 'Planta de Circuitos de Iluminação', 'PROJETO', 12),
  (NULL, 'Planta de Pontos Hidráulicos', 'PROJETO', 13),
  (NULL, 'Detalhamento de Marcenaria', 'PROJETO', 14),
  (NULL, 'Detalhamento de Marmoraria', 'PROJETO', 15),
  (NULL, 'Quantitativos de materiais', 'CONSULTORIA', 16),
  (NULL, 'Planilha de tintas e texturas', 'CONSULTORIA', 17),
  (NULL, 'Lista de orçamentos com lojas parceiras', 'CONSULTORIA', 18),
  (NULL, 'Lista de aquisições de compras complementares', 'CONSULTORIA', 19),
  (NULL, 'Solicitações de orçamentos junto a fornecedores', 'CONSULTORIA', 20);
```

- [ ] **Step 2: Commit**

```bash
git add supabase/migrations/20260420000300_services_and_installments.sql
git commit -m "feat: migration services + contract_installments com RLS e seed"
```

---

## Task 2: Tipos em @prumum/db

**Files:**
- Modify: `packages/db/src/types.ts`

- [ ] **Step 1: Adicionar tipos services e contract_installments**

Adicionar **antes** da definição da tabela `contracts` (que fica por volta da linha 895) os novos tipos:

```typescript
services: {
  Row: {
    id: string;
    company_id: string | null;
    name: string;
    description: string | null;
    category: string | null;
    default_price: number | null;
    sort_order: number;
    status: string;
    created_at: string;
    updated_at: string;
  };
  Insert: {
    id?: string;
    company_id?: string | null;
    name: string;
    description?: string | null;
    category?: string | null;
    default_price?: number | null;
    sort_order?: number;
    status?: string;
  };
  Update: {
    name?: string;
    description?: string | null;
    category?: string | null;
    default_price?: number | null;
    sort_order?: number;
    status?: string;
  };
  Relationships: [];
};
contract_installments: {
  Row: {
    id: string;
    contract_id: string;
    company_id: string;
    description: string;
    value: number;
    due_date: string;
    status: string;
    paid_at: string | null;
    payment_method: string | null;
    notes: string | null;
    sort_order: number;
    created_at: string;
    updated_at: string;
  };
  Insert: {
    id?: string;
    contract_id: string;
    company_id: string;
    description: string;
    value: number;
    due_date: string;
    status?: string;
    paid_at?: string | null;
    payment_method?: string | null;
    notes?: string | null;
    sort_order?: number;
  };
  Update: {
    description?: string;
    value?: number;
    due_date?: string;
    status?: string;
    paid_at?: string | null;
    payment_method?: string | null;
    notes?: string | null;
    sort_order?: number;
  };
  Relationships: [];
};
```

- [ ] **Step 2: Commit**

```bash
git add packages/db/src/types.ts
git commit -m "feat: tipos services + contract_installments em @prumum/db"
```

---

## Task 3: Router services (catálogo de serviços)

**Files:**
- Create: `apps/api/src/trpc/routers/services.router.ts`

- [ ] **Step 1: Criar router**

```typescript
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

export const servicesRouter = router({
  list: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Serviços da empresa
      const { data: companyServices, error: e1 } = await ctx.supabase
        .from('services')
        .select('id, company_id, name, description, category, default_price, sort_order, status, created_at')
        .eq('company_id', input.companyId)
        .eq('status', 'active')
        .order('category', { ascending: true })
        .order('sort_order', { ascending: true });

      // Serviços do sistema (company_id IS NULL)
      const { data: systemServices, error: e2 } = await ctx.supabase
        .from('services')
        .select('id, company_id, name, description, category, default_price, sort_order, status, created_at')
        .is('company_id', null)
        .eq('status', 'active')
        .order('category', { ascending: true })
        .order('sort_order', { ascending: true });

      if (e1) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: e1.message });
      if (e2) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: e2.message });

      return [...(systemServices ?? []), ...(companyServices ?? [])];
    }),

  create: authedProcedure
    .input(z.object({
      companyId: z.string().uuid(),
      name: z.string().trim().min(1),
      description: z.string().optional(),
      category: z.string().optional(),
      defaultPrice: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      // Max sort_order
      const { data: existing } = await ctx.supabase
        .from('services')
        .select('sort_order')
        .eq('company_id', input.companyId)
        .order('sort_order', { ascending: false })
        .limit(1);
      const nextOrder = ((existing?.[0] as { sort_order: number } | undefined)?.sort_order ?? 99) + 1;

      const { data, error } = await ctx.supabase
        .from('services')
        .insert({
          company_id: input.companyId,
          name: input.name,
          description: input.description ?? null,
          category: input.category ? input.category.toUpperCase() : null,
          default_price: input.defaultPrice ?? null,
          sort_order: nextOrder,
        })
        .select('id, company_id, name, description, category, default_price, sort_order, status, created_at')
        .single();
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar serviço.' });
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      name: z.string().trim().min(1).optional(),
      description: z.string().nullable().optional(),
      category: z.string().optional(),
      defaultPrice: z.number().nullable().optional(),
      sortOrder: z.number().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('services')
        .update({
          ...(input.name !== undefined && { name: input.name }),
          ...(input.description !== undefined && { description: input.description }),
          ...(input.category !== undefined && { category: input.category.toUpperCase() }),
          ...(input.defaultPrice !== undefined && { default_price: input.defaultPrice }),
          ...(input.sortOrder !== undefined && { sort_order: input.sortOrder }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, name, description, category, default_price, sort_order')
        .single();
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar.' });
      return data;
    }),

  archive: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { error } = await ctx.supabase
        .from('services')
        .update({ status: 'archived' })
        .eq('id', input.id)
        .eq('company_id', input.companyId);
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
```

- [ ] **Step 2: Commit**

```bash
git add apps/api/src/trpc/routers/services.router.ts
git commit -m "feat: router services — CRUD catálogo de serviços (sistema + empresa)"
```

---

## Task 4: Router contractInstallments (parcelas)

**Files:**
- Create: `apps/api/src/trpc/routers/contract-installments.router.ts`

- [ ] **Step 1: Criar router**

```typescript
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

export const contractInstallmentsRouter = router({
  list: authedProcedure
    .input(z.object({ contractId: z.string().uuid(), companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .select('id, contract_id, company_id, description, value, due_date, status, paid_at, payment_method, notes, sort_order, created_at')
        .eq('contract_id', input.contractId)
        .eq('company_id', input.companyId)
        .order('sort_order', { ascending: true });
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      // Marcar vencidas em tempo real (sem alterar DB)
      const today = new Date().toISOString().split('T')[0]!;
      return (data ?? []).map((inst) => ({
        ...inst,
        status: inst.status === 'pending' && inst.due_date < today ? 'overdue' : inst.status,
      }));
    }),

  listByCompany: authedProcedure
    .input(z.object({ companyId: z.string().uuid(), status: z.enum(['pending', 'paid', 'overdue']).optional() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      let query = ctx.supabase
        .from('contract_installments')
        .select('id, contract_id, description, value, due_date, status, paid_at, sort_order')
        .eq('company_id', input.companyId)
        .order('due_date', { ascending: true });

      if (input.status === 'paid') {
        query = query.eq('status', 'paid');
      } else if (input.status === 'pending') {
        query = query.eq('status', 'pending');
      }
      // overdue é calculado em tempo real, não filtrado no DB

      const { data, error } = await query;
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      const today = new Date().toISOString().split('T')[0]!;
      const result = (data ?? []).map((inst) => ({
        ...inst,
        status: inst.status === 'pending' && inst.due_date < today ? 'overdue' : inst.status,
      }));

      if (input.status === 'overdue') return result.filter((i) => i.status === 'overdue');
      return result;
    }),

  summary: authedProcedure
    .input(z.object({ companyId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .select('value, due_date, status, paid_at')
        .eq('company_id', input.companyId);
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });

      const today = new Date().toISOString().split('T')[0]!;
      const now = new Date();
      const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
      const monthEnd = `${now.getFullYear()}-${String(now.getMonth() + 2).padStart(2, '0')}-01`;

      let pending = 0;
      let overdue = 0;
      let receivedThisMonth = 0;

      for (const inst of data ?? []) {
        const val = Number(inst.value);
        if (inst.status === 'paid') {
          if (inst.paid_at && inst.paid_at >= monthStart && inst.paid_at < monthEnd) {
            receivedThisMonth += val;
          }
        } else {
          // pending
          if (inst.due_date < today) {
            overdue += val;
          } else {
            pending += val;
          }
        }
      }

      return { pending, overdue, receivedThisMonth };
    }),

  create: authedProcedure
    .input(z.object({
      contractId: z.string().uuid(),
      companyId: z.string().uuid(),
      description: z.string().trim().min(1),
      value: z.number().positive(),
      dueDate: z.string(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const { data: existing } = await ctx.supabase
        .from('contract_installments')
        .select('sort_order')
        .eq('contract_id', input.contractId)
        .order('sort_order', { ascending: false })
        .limit(1);
      const nextOrder = ((existing?.[0] as { sort_order: number } | undefined)?.sort_order ?? -1) + 1;

      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .insert({
          contract_id: input.contractId,
          company_id: input.companyId,
          description: input.description,
          value: input.value,
          due_date: input.dueDate,
          sort_order: nextOrder,
        })
        .select('id, contract_id, company_id, description, value, due_date, status, paid_at, payment_method, notes, sort_order, created_at')
        .single();
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar parcela.' });
      return data;
    }),

  createBatch: authedProcedure
    .input(z.object({
      contractId: z.string().uuid(),
      companyId: z.string().uuid(),
      totalValue: z.number().positive(),
      numberOfInstallments: z.number().int().min(1).max(48),
      startDate: z.string(),
      intervalDays: z.number().int().min(1),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);

      const installmentValue = Math.round((input.totalValue / input.numberOfInstallments) * 100) / 100;
      const rows = [];
      const start = new Date(input.startDate + 'T12:00:00');

      for (let i = 0; i < input.numberOfInstallments; i++) {
        const dueDate = new Date(start);
        dueDate.setDate(dueDate.getDate() + i * input.intervalDays);
        rows.push({
          contract_id: input.contractId,
          company_id: input.companyId,
          description: i === 0 ? 'Sinal' : `Parcela ${i + 1}`,
          value: i === input.numberOfInstallments - 1
            ? Math.round((input.totalValue - installmentValue * (input.numberOfInstallments - 1)) * 100) / 100
            : installmentValue,
          due_date: dueDate.toISOString().split('T')[0]!,
          sort_order: i,
        });
      }

      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .insert(rows)
        .select('id, description, value, due_date, status, sort_order');
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao criar parcelas.' });
      return data;
    }),

  update: authedProcedure
    .input(z.object({
      id: z.string().uuid(),
      companyId: z.string().uuid(),
      description: z.string().trim().min(1).optional(),
      value: z.number().positive().optional(),
      dueDate: z.string().optional(),
      status: z.enum(['pending', 'paid']).optional(),
      paidAt: z.string().nullable().optional(),
      paymentMethod: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { data, error } = await ctx.supabase
        .from('contract_installments')
        .update({
          ...(input.description !== undefined && { description: input.description }),
          ...(input.value !== undefined && { value: input.value }),
          ...(input.dueDate !== undefined && { due_date: input.dueDate }),
          ...(input.status !== undefined && { status: input.status }),
          ...(input.paidAt !== undefined && { paid_at: input.paidAt }),
          ...(input.paymentMethod !== undefined && { payment_method: input.paymentMethod }),
          ...(input.notes !== undefined && { notes: input.notes }),
        })
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .select('id, description, value, due_date, status, paid_at, payment_method, notes')
        .single();
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'Erro ao atualizar.' });
      return data;
    }),

  delete: authedProcedure
    .input(z.object({ id: z.string().uuid(), companyId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      await requireCompanyRole(ctx.supabase, input.companyId);
      const { error } = await ctx.supabase
        .from('contract_installments')
        .delete()
        .eq('id', input.id)
        .eq('company_id', input.companyId)
        .eq('status', 'pending');
      if (error) throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: error.message });
      return { ok: true };
    }),
});
```

- [ ] **Step 2: Commit**

```bash
git add apps/api/src/trpc/routers/contract-installments.router.ts
git commit -m "feat: router contractInstallments — CRUD parcelas + createBatch + summary"
```

---

## Task 5: Registrar routers + automação contrato→projeto

**Files:**
- Modify: `apps/api/src/trpc/app.router.ts`
- Modify: `apps/api/src/trpc/routers/contracts.router.ts`

- [ ] **Step 1: Registrar novos routers em app.router.ts**

Adicionar imports:
```typescript
import { servicesRouter } from './routers/services.router';
import { contractInstallmentsRouter } from './routers/contract-installments.router';
```

Adicionar no objeto `router({})`:
```typescript
services: servicesRouter,
contractInstallments: contractInstallmentsRouter,
```

- [ ] **Step 2: Adicionar automação no contracts.router.ts update**

No mutation `update`, **após** o `.single()` e antes do `return data`, adicionar:

```typescript
      // Automação: contrato signed → projeto active
      if (input.status === 'signed' && data) {
        const { data: contract } = await ctx.supabase
          .from('contracts')
          .select('project_id')
          .eq('id', input.id)
          .single();
        if (contract?.project_id) {
          await ctx.supabase
            .from('projects')
            .update({ status: 'active' })
            .eq('id', contract.project_id)
            .eq('status', 'draft');
        }
      }

      // Registrar timestamps de envio/assinatura
      if (input.status === 'sent') {
        await ctx.supabase
          .from('contracts')
          .update({ sent_at: new Date().toISOString() })
          .eq('id', input.id)
          .eq('company_id', input.companyId);
      }
      if (input.status === 'signed') {
        await ctx.supabase
          .from('contracts')
          .update({ signed_at: new Date().toISOString() })
          .eq('id', input.id)
          .eq('company_id', input.companyId);
      }
```

- [ ] **Step 3: Typecheck**

```bash
pnpm --filter @prumum/api exec tsc --noEmit
pnpm --filter @prumum/web exec tsc --noEmit
```

- [ ] **Step 4: Commit**

```bash
git add apps/api/src/trpc/app.router.ts apps/api/src/trpc/routers/contracts.router.ts
git commit -m "feat: registrar services + installments routers, automação contrato→projeto ativo"
```

---

## Task 6: Frontend — tab Serviços nas configurações

**Files:**
- Modify: `apps/web/src/app/painel/configuracoes/page.tsx`

- [ ] **Step 1: Adicionar ícone e tab**

Adicionar função `ServiceIcon` junto aos outros ícones (após `ContractIcon`):

```typescript
function ServiceIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
      <path d="M2 4h12M2 8h8M2 12h10" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="13" cy="8" r="1.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}
```

Adicionar na array `tabs`:
```typescript
{ id: 'servicos', label: 'Serviços', icon: <ServiceIcon /> },
```

- [ ] **Step 2: Adicionar renderização da tab**

Após o bloco `{activeTab === 'contratos' && ...}`, adicionar:

```typescript
      {/* ── TAB: SERVIÇOS ──────────────────────────────── */}
      {activeTab === 'servicos' && companyId && (
        <Reveal delay={isOwner ? 80 : 120}>
          <ServicesTab companyId={companyId} isOwner={isOwner} />
        </Reveal>
      )}
```

- [ ] **Step 3: Criar componente ServicesTab**

Adicionar após o componente `ContractTemplatesTab`:

```typescript
/* ── Services Tab ───────────────────────────────────── */

function ServicesTab({ companyId, isOwner }: { companyId: string; isOwner: boolean }) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPrice, setEditPrice] = useState('');

  const utils = trpc.useUtils();
  const { data: services, isLoading } = trpc.services.list.useQuery({ companyId });

  const createService = trpc.services.create.useMutation({
    onSuccess: () => { utils.services.list.invalidate(); setCreating(false); setNewName(''); setNewDesc(''); setNewCategory(''); setNewPrice(''); },
  });

  const updateService = trpc.services.update.useMutation({
    onSuccess: () => { utils.services.list.invalidate(); setEditingId(null); },
  });

  const archiveService = trpc.services.archive.useMutation({
    onSuccess: () => utils.services.list.invalidate(),
  });

  function handleCreate() {
    if (!newName.trim()) return;
    createService.mutate({
      companyId,
      name: newName.trim(),
      description: newDesc.trim() || undefined,
      category: newCategory.trim() || undefined,
      defaultPrice: newPrice ? parseFloat(newPrice) : undefined,
    });
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-[var(--radius-lg)] bg-[var(--color-bg-surface-subtle)]" />
        ))}
      </div>
    );
  }

  // Agrupar por categoria
  const grouped = new Map<string, typeof services>();
  for (const svc of services ?? []) {
    const cat = svc.category ?? 'OUTROS';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(svc);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">Catálogo de serviços</h2>
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)]">Serviços oferecidos pelo escritório. Usados em contratos e fases.</p>
        </div>
        {isOwner && (
          <Button onClick={() => setCreating(!creating)}>
            <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none">
              <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            Novo serviço
          </Button>
        )}
      </div>

      {/* Form novo serviço */}
      {creating && (
        <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="svc-name">Nome *</Label>
              <Input id="svc-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ex: Planta de Layout" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="svc-cat">Categoria</Label>
              <Input id="svc-cat" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} placeholder="Ex: PROJETO" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="svc-desc">Descrição</Label>
              <Input id="svc-desc" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Opcional" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="svc-price">Preço padrão</Label>
              <Input id="svc-price" value={newPrice} onChange={(e) => setNewPrice(e.target.value)} placeholder="R$ 0,00" />
            </div>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleCreate} disabled={createService.isPending || !newName.trim()}>
              {createService.isPending ? 'Salvando…' : 'Criar serviço'}
            </Button>
            <Button variant="ghost" onClick={() => setCreating(false)}>Cancelar</Button>
          </div>
        </div>
      )}

      {/* Lista agrupada por categoria */}
      {services && services.length === 0 && !creating && (
        <div className="flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-default)] py-14 text-center">
          <p className="text-[14px] text-[var(--color-text-secondary)]">Nenhum serviço cadastrado.</p>
        </div>
      )}

      {[...grouped.entries()].map(([category, items]) => (
        <div key={category} className="flex flex-col gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-tertiary)]">{category}</p>
          {items!.map((svc) => (
            <div
              key={svc.id}
              className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3 transition-all hover:border-[var(--color-border-strong)]"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-[14px] font-medium text-[var(--color-text-primary)]">{svc.name}</span>
                  {!svc.company_id && <Badge tone="info">Sistema</Badge>}
                </div>
                {(svc.description || svc.default_price) && (
                  <span className="text-[12px] text-[var(--color-text-tertiary)]">
                    {svc.description}{svc.description && svc.default_price ? ' · ' : ''}{svc.default_price ? `R$ ${Number(svc.default_price).toFixed(2)}` : ''}
                  </span>
                )}
              </div>
              {isOwner && !!svc.company_id && (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => archiveService.mutate({ id: svc.id, companyId })}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)]"
                    title="Arquivar"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none">
                      <path d="M2 4h12M5.5 4V2.5h5V4M6.5 7v5M9.5 7v5M3.5 4l.5 9.5h8l.5-9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Typecheck**

```bash
pnpm --filter @prumum/web exec tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/app/painel/configuracoes/page.tsx
git commit -m "feat: tab Serviços nas configurações — catálogo agrupado por categoria"
```

---

## Task 7: Frontend — seção Parcelas no detalhe do contrato

**Files:**
- Modify: `apps/web/src/app/painel/projetos/[id]/contratos/page.tsx`

- [ ] **Step 1: Adicionar seção Parcelas no ContractView**

Na função `ContractView`, adicionar query de installments (junto às outras queries):

```typescript
  const { data: installments, isLoading: loadingInstallments } = trpc.contractInstallments.list.useQuery(
    { contractId: contract.id, companyId: companyId! },
    { enabled: !!companyId },
  );
```

Adicionar mutations:

```typescript
  const createInstallment = trpc.contractInstallments.create.useMutation({
    onSuccess: () => utils.contractInstallments.list.invalidate(),
  });

  const createBatch = trpc.contractInstallments.createBatch.useMutation({
    onSuccess: () => utils.contractInstallments.list.invalidate(),
  });

  const updateInstallment = trpc.contractInstallments.update.useMutation({
    onSuccess: () => utils.contractInstallments.list.invalidate(),
  });

  const deleteInstallment = trpc.contractInstallments.delete.useMutation({
    onSuccess: () => utils.contractInstallments.list.invalidate(),
  });
```

Adicionar states:

```typescript
  const [showAddInstallment, setShowAddInstallment] = useState(false);
  const [showBatchForm, setShowBatchForm] = useState(false);
  const [instDesc, setInstDesc] = useState('');
  const [instValue, setInstValue] = useState('');
  const [instDate, setInstDate] = useState('');
  const [batchTotal, setBatchTotal] = useState('');
  const [batchCount, setBatchCount] = useState('4');
  const [batchStart, setBatchStart] = useState('');
  const [batchInterval, setBatchInterval] = useState('30');
  const [payModal, setPayModal] = useState<string | null>(null);
  const [payDate, setPayDate] = useState(new Date().toISOString().split('T')[0]!);
  const [payMethod, setPayMethod] = useState('pix');
```

- [ ] **Step 2: Adicionar renderização**

Após o bloco de assinaturas e antes do footer, adicionar seção **no-print** (parcelas são gestão, não imprimem no contrato):

```typescript
            {/* ── PARCELAS (não imprime) ────────────────────── */}
            <div className="no-print border-t border-[var(--color-border-default)] px-6 py-8 sm:px-10">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-tertiary)]">
                  Parcelas / Contas a receber
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setShowBatchForm(!showBatchForm); setShowAddInstallment(false); }}
                    className="text-[12px] font-medium text-[var(--color-brand-accent)] hover:underline"
                  >
                    Dividir em parcelas
                  </button>
                  <Button size="sm" onClick={() => { setShowAddInstallment(!showAddInstallment); setShowBatchForm(false); }}>
                    + Parcela
                  </Button>
                </div>
              </div>

              {/* Form batch */}
              {showBatchForm && (
                <div className="mb-4 flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface-subtle)] p-4">
                  <p className="text-[13px] font-medium text-[var(--color-text-primary)]">Dividir em parcelas iguais</p>
                  <div className="grid gap-3 sm:grid-cols-4">
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-[var(--color-text-tertiary)]">Valor total</span>
                      <Input value={batchTotal} onChange={(e) => setBatchTotal(e.target.value)} placeholder="R$ 0,00" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-[var(--color-text-tertiary)]">Nº parcelas</span>
                      <Input value={batchCount} onChange={(e) => setBatchCount(e.target.value)} placeholder="4" />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-[var(--color-text-tertiary)]">Data inicial</span>
                      <Input type="date" value={batchStart} onChange={(e) => setBatchStart(e.target.value)} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-[var(--color-text-tertiary)]">Intervalo (dias)</span>
                      <Input value={batchInterval} onChange={(e) => setBatchInterval(e.target.value)} placeholder="30" />
                    </div>
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      const total = parseFloat(batchTotal.replace(/[^\d.,]/g, '').replace(',', '.'));
                      if (!total || !batchStart) return;
                      createBatch.mutate({
                        contractId: contract.id,
                        companyId: companyId!,
                        totalValue: total,
                        numberOfInstallments: parseInt(batchCount) || 4,
                        startDate: batchStart,
                        intervalDays: parseInt(batchInterval) || 30,
                      });
                      setShowBatchForm(false);
                    }}
                    disabled={createBatch.isPending}
                  >
                    {createBatch.isPending ? 'Gerando…' : 'Gerar parcelas'}
                  </Button>
                </div>
              )}

              {/* Form parcela individual */}
              {showAddInstallment && (
                <div className="mb-4 flex flex-wrap gap-2 items-end">
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--color-text-tertiary)]">Descrição</span>
                    <Input value={instDesc} onChange={(e) => setInstDesc(e.target.value)} placeholder="Sinal" style={{ width: '160px' }} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--color-text-tertiary)]">Valor</span>
                    <Input value={instValue} onChange={(e) => setInstValue(e.target.value)} placeholder="R$ 0,00" style={{ width: '120px' }} />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-[11px] text-[var(--color-text-tertiary)]">Vencimento</span>
                    <Input type="date" value={instDate} onChange={(e) => setInstDate(e.target.value)} style={{ width: '150px' }} />
                  </div>
                  <Button
                    size="sm"
                    onClick={() => {
                      const val = parseFloat(instValue.replace(/[^\d.,]/g, '').replace(',', '.'));
                      if (!instDesc.trim() || !val || !instDate) return;
                      createInstallment.mutate({ contractId: contract.id, companyId: companyId!, description: instDesc.trim(), value: val, dueDate: instDate });
                      setInstDesc(''); setInstValue(''); setInstDate('');
                    }}
                    disabled={createInstallment.isPending}
                  >
                    Adicionar
                  </Button>
                </div>
              )}

              {/* Lista de parcelas */}
              {installments && installments.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  {installments.map((inst) => (
                    <div key={inst.id} className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-4 py-3">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="text-[13px] font-medium text-[var(--color-text-primary)]">{inst.description}</span>
                        <span className="text-[12px] text-[var(--color-text-tertiary)]">
                          Venc: {new Date(inst.due_date + 'T12:00:00').toLocaleDateString('pt-BR')}
                          {inst.paid_at && ` · Pago em ${new Date(inst.paid_at + 'T12:00:00').toLocaleDateString('pt-BR')}`}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                          {formatCurrency(Number(inst.value))}
                        </span>
                        <Badge tone={inst.status === 'paid' ? 'success' : inst.status === 'overdue' ? 'error' : 'warning'}>
                          {inst.status === 'paid' ? 'Pago' : inst.status === 'overdue' ? 'Vencido' : 'Pendente'}
                        </Badge>
                        {inst.status !== 'paid' && (
                          <button
                            type="button"
                            onClick={() => {
                              updateInstallment.mutate({
                                id: inst.id,
                                companyId: companyId!,
                                status: 'paid',
                                paidAt: new Date().toISOString().split('T')[0]!,
                                paymentMethod: 'pix',
                              });
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-success-300)] px-2 text-[11px] font-medium text-[var(--color-success-700)] transition-colors hover:bg-[var(--color-success-100)]"
                            title="Marcar como pago"
                          >
                            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                              <path d="M2.5 6l2.5 2.5 4.5-5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                            Pagar
                          </button>
                        )}
                        {inst.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => deleteInstallment.mutate({ id: inst.id, companyId: companyId! })}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-text-tertiary)] hover:bg-[var(--color-error-100)] hover:text-[var(--color-error-700)]"
                            title="Remover"
                          >
                            <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none">
                              <path d="M3 3l6 6M9 3l-6 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  {/* Total */}
                  <div className="mt-2 flex items-center justify-between border-t border-[var(--color-border-default)] pt-3">
                    <span className="text-[12px] text-[var(--color-text-tertiary)]">
                      {installments.filter((i) => i.status === 'paid').length} de {installments.length} pagas
                    </span>
                    <span className="text-[14px] font-semibold text-[var(--color-text-primary)]">
                      Total: {formatCurrency(installments.reduce((sum, i) => sum + Number(i.value), 0))}
                    </span>
                  </div>
                </div>
              )}

              {installments && installments.length === 0 && !showAddInstallment && !showBatchForm && (
                <p className="text-[13px] text-[var(--color-text-tertiary)]">
                  Nenhuma parcela cadastrada. Use &ldquo;Dividir em parcelas&rdquo; para gerar automaticamente.
                </p>
              )}
            </div>
```

- [ ] **Step 3: Adicionar utils no ContractView**

Adicionar no início do componente (junto às outras utils):
```typescript
  const utils = trpc.useUtils();
```

- [ ] **Step 4: Typecheck**

```bash
pnpm --filter @prumum/web exec tsc --noEmit
```

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/app/painel/projetos/[id]/contratos/page.tsx
git commit -m "feat: seção Parcelas no contrato — adicionar, dividir em lote, pagar, remover"
```

---

## Checklist de validação

Após todos os tasks:

- [ ] Typecheck clean em ambos os apps
- [ ] Migration pronta para `supabase db push`
- [ ] Tab Serviços funciona: lista sistema + empresa, criar, arquivar
- [ ] Parcelas: criar individual, criar em lote (dividir), marcar como pago, remover
- [ ] Contrato assinado → projeto muda para ativo automaticamente
- [ ] Parcelas vencidas mostram badge "Vencido" vermelho automaticamente
