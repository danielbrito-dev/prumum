# Portal do Cliente + CRUD de Clientes/Projetos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implementar o CRUD básico de clientes e projetos no painel do escritório, e em seguida o Portal do Cliente conforme `docs/feature-client-communication-portal.md` — incluindo entregas, diário de projeto, imagens/3D, lista de compras, manual do cliente e manual de obra.

**Architecture:** Fase 0 adiciona páginas de UI ao App Router consumindo tRPC routers já existentes (clients.list/create, projects.list/create). Fase 1 cria 5 novas tabelas no Supabase (migration via MCP ou pg direto) + novos tRPC routers. Fase 2 adiciona UI de publicação no painel. Fase 3 reformula o `/cliente` existente com navegação por seções. Tudo dentro do monorepo pnpm existente; web = Next 16, api = NestJS + tRPC bundlado com esbuild.

**Tech Stack:** Next.js 16 App Router, tRPC 11 (react-query), NestJS 11, Supabase (Postgres + Storage + Auth), Tailwind v4 com tokens Prumum, Zod

---

## File Structure

### Fase 0 — CRUD Clientes + Projetos (UI no painel)

```
apps/web/src/app/painel/clientes/
  page.tsx                     # Server Component — lista clientes (tRPC query)
  novo/page.tsx                # Server Component — form criar cliente
  novo/client-create-form.tsx  # 'use client' — form com validação

apps/web/src/app/painel/projetos/
  page.tsx                     # Server Component — lista projetos
  novo/page.tsx                # Server Component — form criar projeto
  novo/project-create-form.tsx # 'use client' — form com select de cliente
  [id]/page.tsx                # Server Component — detalhe do projeto (hub)
  [id]/layout.tsx              # Layout com sub-nav (portal, etapas, etc.)
```

### Fase 1 — Schema Portal (migrations + tRPC)

```
supabase/migrations/
  20260416000300_portal_schema.sql   # 5 novas tabelas + enums
  20260416000400_portal_rls.sql      # RLS policies pro portal

packages/db/src/types.ts             # Modify — adicionar tipos das 5 novas tabelas

apps/api/src/trpc/routers/
  portal-deliveries.router.ts        # CRUD delivery items + assets
  portal-journal.router.ts           # CRUD journal entries
  portal-guides.router.ts            # CRUD guides (manual cliente + obra)
  portal-sections.router.ts          # Listar/reordenar seções do portal

apps/api/src/trpc/app.router.ts      # Modify — registrar 4 novos routers
```

### Fase 2 — UI Escritório (publicação no portal)

```
apps/web/src/app/painel/projetos/[id]/portal/
  page.tsx                           # Overview das seções do portal
  entregas/page.tsx                  # Lista + crud de entregas
  entregas/nova/page.tsx             # Form nova entrega
  entregas/nova/delivery-form.tsx    # 'use client'
  diario/page.tsx                    # Lista cronológica + form inline
  diario/journal-form.tsx            # 'use client'
  imagens/page.tsx                   # Grid de imagens + upload
  imagens/image-upload.tsx           # 'use client'
  compras/page.tsx                   # Lista de compras
  compras/nova/page.tsx              # Form nova lista
  manual-cliente/page.tsx            # Editor de texto do manual
  manual-cliente/guide-editor.tsx    # 'use client'
  manual-obra/page.tsx               # Editor de texto do manual
  manual-obra/guide-editor-obra.tsx  # 'use client'

apps/web/src/components/portal/
  file-upload.tsx                    # Componente de upload reutilizável
  visibility-toggle.tsx              # Toggle interno/cliente
```

### Fase 3 — Portal do Cliente (read-only)

```
apps/web/src/app/cliente/[projectId]/
  layout.tsx                 # Layout com sidebar de seções
  page.tsx                   # Visão geral (nome, status, updates)
  entregas/page.tsx          # Entregas visíveis pro cliente
  diario/page.tsx            # Diário visível pro cliente
  imagens/page.tsx           # Galeria de imagens
  compras/page.tsx           # Listas de compras
  manual/page.tsx            # Manual do cliente
  obra/page.tsx              # Manual de obra
```

---

## Task Breakdown

### Task 1: CRUD Clientes — Lista

**Files:**
- Create: `apps/web/src/app/painel/clientes/page.tsx`

- [ ] **Step 1: Create the clients list page**

```tsx
// apps/web/src/app/painel/clientes/page.tsx
'use client';

import Link from 'next/link';
import { Badge, Button } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';
import { Reveal } from '@/components/site/reveal';

// TODO: companyId precisa vir de um context/store — por ora ler do primeiro membership
export default function ClientesPage() {
  // Temporariamente usar a primeira company do user
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;

  const { data: clients, isLoading } = trpc.clients.list.useQuery(
    { companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  if (isLoading || !companyId) {
    return (
      <div className="mx-auto max-w-[960px]">
        <p className="text-[var(--color-text-secondary)]">Carregando…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="flex items-center justify-between">
        <div>
          <p className="technical-label">Clientes</p>
          <h1 className="mt-2 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            Clientes do escritório
          </h1>
        </div>
        <Link href="/painel/clientes/novo">
          <Button size="md">Novo cliente</Button>
        </Link>
      </div>

      {clients && clients.length === 0 ? (
        <Reveal>
          <div className="mt-10 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-10 text-center">
            <p className="text-[15px] text-[var(--color-text-secondary)]">
              Nenhum cliente cadastrado ainda.
            </p>
            <Link href="/painel/clientes/novo" className="mt-4 inline-block">
              <Button size="sm">Cadastrar primeiro cliente</Button>
            </Link>
          </div>
        </Reveal>
      ) : (
        <div className="mt-8 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
          {clients?.map((client) => (
            <div
              key={client.id}
              className="group flex items-center justify-between py-4 transition-all hover:pl-1"
            >
              <div>
                <p className="text-[15px] font-medium text-[var(--color-text-primary)]">
                  {client.name}
                </p>
                <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
                  {client.email ?? 'sem e-mail'}{client.phone ? ` · ${client.phone}` : ''}
                </p>
              </div>
              <Badge tone={client.status === 'active' ? 'success' : 'neutral'}>
                {client.status === 'active' ? 'ativo' : 'inativo'}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Verify page renders in browser**

Run: `pnpm --filter @prumum/web dev`
Navigate to: `http://localhost:3000/painel/clientes`
Expected: Page renders with "Carregando…" then list or empty state

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/painel/clientes/page.tsx
git commit -m "feat(web): add clients list page in painel"
```

---

### Task 2: CRUD Clientes — Criar

**Files:**
- Create: `apps/web/src/app/painel/clientes/novo/page.tsx`
- Create: `apps/web/src/app/painel/clientes/novo/client-create-form.tsx`

- [ ] **Step 1: Create the form component**

```tsx
// apps/web/src/app/painel/clientes/novo/client-create-form.tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

export function ClientCreateForm({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [document, setDocument] = useState('');
  const [error, setError] = useState<string | null>(null);

  const createClient = trpc.clients.create.useMutation({
    onSuccess: () => {
      router.push('/painel/clientes');
      router.refresh();
    },
    onError: (err) => {
      setError(err.message || 'Erro ao criar cliente.');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Informe o nome do cliente.');
      return;
    }
    createClient.mutate({
      companyId,
      name: name.trim(),
      email: email.trim() || undefined,
      phone: phone.trim() || undefined,
      document: document.trim() || undefined,
    });
  }

  const loading = createClient.isPending;

  return (
    <form onSubmit={onSubmit} className="flex max-w-[520px] flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome do cliente</Label>
        <Input
          id="name"
          placeholder="Nome completo ou razão social"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">
            E-mail <span className="text-[var(--color-text-tertiary)] text-[11px]">opcional</span>
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="cliente@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="phone">
            Telefone <span className="text-[var(--color-text-tertiary)] text-[11px]">opcional</span>
          </Label>
          <Input
            id="phone"
            type="tel"
            placeholder="(00) 0 0000-0000"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="document">
          CPF/CNPJ <span className="text-[var(--color-text-tertiary)] text-[11px]">opcional</span>
        </Label>
        <Input
          id="document"
          placeholder="000.000.000-00"
          value={document}
          onChange={(e) => setDocument(e.target.value)}
        />
      </div>

      {error && (
        <p className="text-[13px] text-[var(--color-text-error)]" role="alert">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
        <Button type="submit" disabled={loading}>
          {loading ? 'Salvando…' : 'Cadastrar cliente'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push('/painel/clientes')}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
```

- [ ] **Step 2: Create the page wrapper**

```tsx
// apps/web/src/app/painel/clientes/novo/page.tsx
'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { ClientCreateForm } from './client-create-form';

export default function NovoClientePage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;

  if (!companyId) {
    return <p className="text-[var(--color-text-secondary)]">Carregando…</p>;
  }

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
        <Link href="/painel/clientes" className="hover:text-[var(--color-text-primary)]">
          Clientes
        </Link>
        <span>/</span>
        <span className="text-[var(--color-text-primary)]">Novo</span>
      </div>
      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Cadastrar cliente
      </h1>
      <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
        Preencha os dados básicos. E-mail e telefone são opcionais e podem ser adicionados depois.
      </p>
      <div className="mt-8">
        <ClientCreateForm companyId={companyId} />
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Verify in browser**

Navigate to: `http://localhost:3000/painel/clientes/novo`
Expected: Form renders with nome, email, phone, document fields + submit button

- [ ] **Step 4: Commit**

```bash
git add apps/web/src/app/painel/clientes/novo/
git commit -m "feat(web): add create client form"
```

---

### Task 3: CRUD Projetos — Lista + Criar

**Files:**
- Create: `apps/web/src/app/painel/projetos/page.tsx`
- Create: `apps/web/src/app/painel/projetos/novo/page.tsx`
- Create: `apps/web/src/app/painel/projetos/novo/project-create-form.tsx`

- [ ] **Step 1: Create projects list page**

```tsx
// apps/web/src/app/painel/projetos/page.tsx
'use client';

import Link from 'next/link';
import { Badge, Button } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

const statusLabel: Record<string, { label: string; tone: 'neutral' | 'success' | 'warning' | 'info' }> = {
  draft: { label: 'Rascunho', tone: 'neutral' },
  active: { label: 'Ativo', tone: 'success' },
  paused: { label: 'Pausado', tone: 'warning' },
  completed: { label: 'Concluído', tone: 'info' },
  archived: { label: 'Arquivado', tone: 'neutral' },
};

export default function ProjetosPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;

  const { data: projects, isLoading } = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  if (isLoading || !companyId) {
    return (
      <div className="mx-auto max-w-[960px]">
        <p className="text-[var(--color-text-secondary)]">Carregando…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="flex items-center justify-between">
        <div>
          <p className="technical-label">Projetos</p>
          <h1 className="mt-2 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
            Projetos do escritório
          </h1>
        </div>
        <Link href="/painel/projetos/novo">
          <Button size="md">Novo projeto</Button>
        </Link>
      </div>

      {projects && projects.length === 0 ? (
        <div className="mt-10 rounded-[var(--radius-lg)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] p-10 text-center">
          <p className="text-[15px] text-[var(--color-text-secondary)]">
            Nenhum projeto ainda. Cadastre um cliente primeiro, depois crie o projeto.
          </p>
          <Link href="/painel/projetos/novo" className="mt-4 inline-block">
            <Button size="sm">Criar primeiro projeto</Button>
          </Link>
        </div>
      ) : (
        <div className="mt-8 divide-y divide-[var(--color-border-default)] border-y border-[var(--color-border-default)]">
          {projects?.map((project) => {
            const s = statusLabel[project.status] ?? statusLabel.draft!;
            return (
              <Link
                key={project.id}
                href={`/painel/projetos/${project.id}`}
                className="group flex items-center justify-between py-4 transition-all hover:pl-1"
              >
                <div>
                  <p className="text-[15px] font-medium text-[var(--color-text-primary)]">
                    {project.name}
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--color-text-secondary)]">
                    {project.due_at
                      ? `Prazo: ${new Date(project.due_at).toLocaleDateString('pt-BR')}`
                      : 'Sem prazo definido'}
                  </p>
                </div>
                <Badge tone={s.tone}>{s.label}</Badge>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create project form component**

```tsx
// apps/web/src/app/painel/projetos/novo/project-create-form.tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button, Input, Label } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

export function ProjectCreateForm({ companyId }: { companyId: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [clientId, setClientId] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: clients } = trpc.clients.list.useQuery({ companyId });

  const createProject = trpc.projects.create.useMutation({
    onSuccess: (data) => {
      router.push(`/painel/projetos/${data.id}`);
      router.refresh();
    },
    onError: (err) => {
      setError(err.message || 'Erro ao criar projeto.');
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Informe o nome do projeto.');
      return;
    }
    if (!clientId) {
      setError('Selecione o cliente deste projeto.');
      return;
    }
    createProject.mutate({ companyId, clientId, name: name.trim() });
  }

  const loading = createProject.isPending;

  return (
    <form onSubmit={onSubmit} className="flex max-w-[520px] flex-col gap-5" noValidate>
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Nome do projeto</Label>
        <Input
          id="name"
          placeholder="Residência Vila Madalena"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="clientId">Cliente</Label>
        <select
          id="clientId"
          value={clientId}
          onChange={(e) => setClientId(e.target.value)}
          required
          className="h-11 rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-surface)] px-3 text-[14.5px] text-[var(--color-text-primary)] transition-colors focus:border-[var(--color-border-focus)] focus:outline-none"
        >
          <option value="">Selecione o cliente</option>
          {clients?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        {clients?.length === 0 && (
          <p className="text-[12.5px] text-[var(--color-text-tertiary)]">
            Cadastre um cliente primeiro na aba Clientes.
          </p>
        )}
      </div>

      {error && (
        <p className="text-[13px] text-[var(--color-text-error)]" role="alert">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3 border-t border-[var(--color-border-default)] pt-5">
        <Button type="submit" disabled={loading}>
          {loading ? 'Criando…' : 'Criar projeto'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() => router.push('/painel/projetos')}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
```

- [ ] **Step 3: Create the page wrapper**

```tsx
// apps/web/src/app/painel/projetos/novo/page.tsx
'use client';

import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { ProjectCreateForm } from './project-create-form';

export default function NovoProjetoPage() {
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;

  if (!companyId) {
    return <p className="text-[var(--color-text-secondary)]">Carregando…</p>;
  }

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
        <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">
          Projetos
        </Link>
        <span>/</span>
        <span className="text-[var(--color-text-primary)]">Novo</span>
      </div>
      <h1 className="mt-4 font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
        Criar projeto
      </h1>
      <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
        Vincule a um cliente existente. As etapas e o portal do cliente podem ser configurados depois.
      </p>
      <div className="mt-8">
        <ProjectCreateForm companyId={companyId} />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify in browser**

Navigate to: `http://localhost:3000/painel/projetos` and `/painel/projetos/novo`
Expected: Lista de projetos vazia + form com nome e select de cliente

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/app/painel/projetos/
git commit -m "feat(web): add projects list + create pages"
```

---

### Task 4: Projeto Detalhe (hub)

**Files:**
- Create: `apps/web/src/app/painel/projetos/[id]/page.tsx`

- [ ] **Step 1: Create project detail page (hub para portal)**

```tsx
// apps/web/src/app/painel/projetos/[id]/page.tsx
'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@prumum/ui';
import { trpc } from '@/lib/trpc/client';

const statusLabel: Record<string, { label: string; tone: 'neutral' | 'success' | 'warning' | 'info' }> = {
  draft: { label: 'Rascunho', tone: 'neutral' },
  active: { label: 'Ativo', tone: 'success' },
  paused: { label: 'Pausado', tone: 'warning' },
  completed: { label: 'Concluído', tone: 'info' },
  archived: { label: 'Arquivado', tone: 'neutral' },
};

const portalSections = [
  { href: 'portal/entregas', title: 'Entregas', desc: 'Materiais e documentos do projeto' },
  { href: 'portal/diario', title: 'Diário', desc: 'Registros cronológicos do projeto' },
  { href: 'portal/imagens', title: 'Imagens e 3D', desc: 'Materiais visuais' },
  { href: 'portal/compras', title: 'Lista de compras', desc: 'Listas de materiais e fornecedores' },
  { href: 'portal/manual-cliente', title: 'Manual do cliente', desc: 'Orientações para o cliente' },
  { href: 'portal/manual-obra', title: 'Manual de obra', desc: 'Orientações sobre a obra' },
];

export default function ProjetoDetalhePage() {
  const { id } = useParams<{ id: string }>();
  const { data: companies } = trpc.companies.listMine.useQuery();
  const companyId = companies?.[0]?.id;

  const { data: projects } = trpc.projects.list.useQuery(
    { companyId: companyId! },
    { enabled: Boolean(companyId) },
  );

  const project = projects?.find((p) => p.id === id);

  if (!project) {
    return <p className="text-[var(--color-text-secondary)]">Carregando projeto…</p>;
  }

  const s = statusLabel[project.status] ?? statusLabel.draft!;

  return (
    <div className="mx-auto max-w-[960px]">
      <div className="flex items-center gap-3 text-[13px] text-[var(--color-text-secondary)]">
        <Link href="/painel/projetos" className="hover:text-[var(--color-text-primary)]">
          Projetos
        </Link>
        <span>/</span>
        <span className="text-[var(--color-text-primary)]">{project.name}</span>
      </div>

      <div className="mt-4 flex items-center gap-4">
        <h1 className="font-[var(--font-display)] text-[28px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          {project.name}
        </h1>
        <Badge tone={s.tone}>{s.label}</Badge>
      </div>

      <p className="technical-label mt-10">Portal do cliente</p>
      <p className="mt-2 text-[14px] text-[var(--color-text-secondary)]">
        Organize entregas, registros e orientações que serão visíveis para o cliente neste projeto.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {portalSections.map((section) => (
          <Link key={section.href} href={`/painel/projetos/${id}/${section.href}`}>
            <Card className="group h-full transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)]">
              <CardHeader>
                <CardTitle className="text-[16px]">{section.title}</CardTitle>
                <CardDescription>{section.desc}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Verify in browser**

Navigate to: `http://localhost:3000/painel/projetos/<uuid>`
Expected: Header com nome + status + grid de 6 cards de portal

- [ ] **Step 3: Commit**

```bash
git add apps/web/src/app/painel/projetos/\[id\]/page.tsx
git commit -m "feat(web): add project detail page with portal section grid"
```

---

### Task 5: Schema do Portal (migration)

**Files:**
- Create: `supabase/migrations/20260416000300_portal_schema.sql`
- Modify: `packages/db/src/types.ts`

- [ ] **Step 1: Write the migration SQL**

```sql
-- supabase/migrations/20260416000300_portal_schema.sql
-- Portal do Cliente — 5 novas tabelas conforme feature-client-communication-portal.md

create type public.portal_section_type as enum (
  'deliveries', 'journal', 'images', 'shopping_list',
  'client_manual', 'construction_manual'
);

create type public.delivery_content_type as enum (
  'file', 'image', 'pdf', 'spreadsheet', 'link', 'rich_text'
);

create type public.guide_type as enum (
  'client_manual', 'construction_manual'
);

-- 1. Seções do portal (configuração por projeto)
create table public.project_client_portal_sections (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null references public.companies(id) on delete cascade,
  project_id  uuid not null references public.projects(id) on delete cascade,
  type        public.portal_section_type not null,
  title       text not null,
  description text,
  sort_order  int not null default 0,
  is_enabled  boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (project_id, type)
);

create index on public.project_client_portal_sections (project_id);

-- 2. Entregas (delivery items)
create table public.project_delivery_items (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies(id) on delete cascade,
  project_id          uuid not null references public.projects(id) on delete cascade,
  section_type        public.portal_section_type not null default 'deliveries',
  category            text,
  title               text not null,
  description         text,
  content_type        public.delivery_content_type not null default 'file',
  visibility          public.file_visibility not null default 'internal',
  created_by_user_id  uuid references public.users(id) on delete set null,
  published_at        timestamptz,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index on public.project_delivery_items (project_id);
create index on public.project_delivery_items (company_id);
create index on public.project_delivery_items (visibility);

-- 3. Assets de entrega (arquivos/links vinculados a um delivery item)
create table public.project_delivery_assets (
  id                uuid primary key default gen_random_uuid(),
  delivery_item_id  uuid not null references public.project_delivery_items(id) on delete cascade,
  asset_type        public.delivery_content_type not null,
  storage_path      text,
  external_url      text,
  text_content      text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index on public.project_delivery_assets (delivery_item_id);

-- 4. Diário de projeto
create table public.project_journal_entries (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies(id) on delete cascade,
  project_id          uuid not null references public.projects(id) on delete cascade,
  title               text not null,
  content             text,
  visibility          public.file_visibility not null default 'internal',
  created_by_user_id  uuid references public.users(id) on delete set null,
  entry_date          date not null default current_date,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index on public.project_journal_entries (project_id);
create index on public.project_journal_entries (entry_date);

-- 5. Guias (manual do cliente + manual de obra)
create table public.project_client_guides (
  id                  uuid primary key default gen_random_uuid(),
  company_id          uuid not null references public.companies(id) on delete cascade,
  project_id          uuid not null references public.projects(id) on delete cascade,
  guide_type          public.guide_type not null,
  title               text not null,
  content             text,
  visibility          public.file_visibility not null default 'client',
  created_by_user_id  uuid references public.users(id) on delete set null,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  unique (project_id, guide_type)
);

create index on public.project_client_guides (project_id);

-- updated_at triggers
do $$
declare t text;
begin
  for t in
    select unnest(array[
      'project_client_portal_sections',
      'project_delivery_items',
      'project_delivery_assets',
      'project_journal_entries',
      'project_client_guides'
    ])
  loop
    execute format(
      'create trigger trg_%I_updated_at before update on public.%I
       for each row execute function public.set_updated_at();',
      t, t
    );
  end loop;
end $$;
```

- [ ] **Step 2: Apply migration via pg**

Run:
```bash
cd ~/Desktop/personal/prumum && NODE_TLS_REJECT_UNAUTHORIZED=0 node -e "
const fs = require('fs');
const { Client } = require('pg');
async function run() {
  const c = new Client({ connectionString: 'postgres://postgres.xipalybqshcnardztscs:JQJMvbGWY7yrsrUU@aws-1-us-east-1.pooler.supabase.com:5432/postgres', ssl: true });
  await c.connect();
  const sql = fs.readFileSync('supabase/migrations/20260416000300_portal_schema.sql', 'utf-8');
  await c.query(sql);
  const { rows } = await c.query(\"SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename\");
  console.log('Tables:', rows.map(r => r.tablename));
  await c.end();
}
run();
"
```

Expected: 14 tables listed (9 existing + 5 new)

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/20260416000300_portal_schema.sql
git commit -m "feat(db): add portal schema — 5 new tables for client portal"
```

---

### Task 6: RLS do Portal (migration)

**Files:**
- Create: `supabase/migrations/20260416000400_portal_rls.sql`

- [ ] **Step 1: Write the RLS migration**

```sql
-- supabase/migrations/20260416000400_portal_rls.sql
-- RLS para as 5 tabelas do portal do cliente.

-- portal_sections
alter table public.project_client_portal_sections enable row level security;

create policy "team manages portal sections"
  on public.project_client_portal_sections for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

-- delivery_items
alter table public.project_delivery_items enable row level security;

create policy "team manages delivery items"
  on public.project_delivery_items for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

create policy "client_viewer reads visible delivery items"
  on public.project_delivery_items for select
  to authenticated
  using (
    visibility = 'client'
    and project_id in (
      select p.id from public.projects p
      where p.client_id in (select public.current_user_client_ids())
    )
  );

-- delivery_assets
alter table public.project_delivery_assets enable row level security;

create policy "team manages delivery assets"
  on public.project_delivery_assets for all
  to authenticated
  using (
    exists (
      select 1 from public.project_delivery_items di
      where di.id = project_delivery_assets.delivery_item_id
        and di.company_id in (select public.current_user_company_ids())
    )
  )
  with check (
    exists (
      select 1 from public.project_delivery_items di
      where di.id = project_delivery_assets.delivery_item_id
        and di.company_id in (select public.current_user_company_ids())
    )
  );

create policy "client_viewer reads assets of visible items"
  on public.project_delivery_assets for select
  to authenticated
  using (
    exists (
      select 1 from public.project_delivery_items di
      where di.id = project_delivery_assets.delivery_item_id
        and di.visibility = 'client'
        and di.project_id in (
          select p.id from public.projects p
          where p.client_id in (select public.current_user_client_ids())
        )
    )
  );

-- journal_entries
alter table public.project_journal_entries enable row level security;

create policy "team manages journal entries"
  on public.project_journal_entries for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

create policy "client_viewer reads visible journal entries"
  on public.project_journal_entries for select
  to authenticated
  using (
    visibility = 'client'
    and project_id in (
      select p.id from public.projects p
      where p.client_id in (select public.current_user_client_ids())
    )
  );

-- client_guides
alter table public.project_client_guides enable row level security;

create policy "team manages client guides"
  on public.project_client_guides for all
  to authenticated
  using (company_id in (select public.current_user_company_ids()))
  with check (company_id in (select public.current_user_company_ids()));

create policy "client_viewer reads visible guides"
  on public.project_client_guides for select
  to authenticated
  using (
    visibility = 'client'
    and project_id in (
      select p.id from public.projects p
      where p.client_id in (select public.current_user_client_ids())
    )
  );
```

- [ ] **Step 2: Apply migration via pg** (same pattern as Task 5 Step 2)

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/20260416000400_portal_rls.sql
git commit -m "feat(db): add RLS policies for portal tables"
```

---

### Task 7: Tipos TS do portal

**Files:**
- Modify: `packages/db/src/types.ts`
- Modify: `packages/db/src/index.ts`

- [ ] **Step 1: Add new enum types and table types to packages/db/src/types.ts**

Add after the existing enums:
```typescript
export type PortalSectionType = 'deliveries' | 'journal' | 'images' | 'shopping_list' | 'client_manual' | 'construction_manual';
export type DeliveryContentType = 'file' | 'image' | 'pdf' | 'spreadsheet' | 'link' | 'rich_text';
export type GuideType = 'client_manual' | 'construction_manual';
```

Add 5 new table definitions to `Database.public.Tables` following the exact same pattern as existing tables (Row/Insert/Update, no intersection types).

- [ ] **Step 2: Re-export new types from packages/db/src/index.ts**

- [ ] **Step 3: Verify typecheck**

Run: `pnpm --filter @prumum/api exec tsc --noEmit && pnpm --filter @prumum/web exec tsc --noEmit`

- [ ] **Step 4: Commit**

```bash
git add packages/db/src/
git commit -m "feat(db): add TypeScript types for portal tables"
```

---

### Task 8: tRPC Routers do Portal (backend)

**Files:**
- Create: `apps/api/src/trpc/routers/portal-deliveries.router.ts`
- Create: `apps/api/src/trpc/routers/portal-journal.router.ts`
- Create: `apps/api/src/trpc/routers/portal-guides.router.ts`
- Modify: `apps/api/src/trpc/app.router.ts`

- [ ] **Step 1: Create deliveries router**

Procedures: `list` (by project + optional visibility filter), `create`, `update`, `delete`

- [ ] **Step 2: Create journal router**

Procedures: `list` (by project, ordered by entry_date desc), `create`, `update`, `delete`

- [ ] **Step 3: Create guides router**

Procedures: `get` (by project + guide_type), `upsert` (create or update)

- [ ] **Step 4: Register in app.router.ts**

- [ ] **Step 5: Build API**

Run: `pnpm --filter @prumum/api build`
Expected: bundle.cjs generated without errors

- [ ] **Step 6: Commit**

```bash
git add apps/api/src/trpc/routers/portal-*.ts apps/api/src/trpc/app.router.ts
git commit -m "feat(api): add tRPC routers for portal deliveries, journal, guides"
```

---

### Task 9: UI Escritório — Portal Entregas

**Files:**
- Create: `apps/web/src/app/painel/projetos/[id]/portal/entregas/page.tsx`
- Create: `apps/web/src/app/painel/projetos/[id]/portal/entregas/nova/page.tsx`
- Create: `apps/web/src/app/painel/projetos/[id]/portal/entregas/nova/delivery-form.tsx`
- Create: `apps/web/src/components/portal/visibility-toggle.tsx`

- [ ] **Step 1: Create visibility toggle component**
- [ ] **Step 2: Create delivery form**
- [ ] **Step 3: Create delivery list page**
- [ ] **Step 4: Create new delivery page wrapper**
- [ ] **Step 5: Verify in browser**
- [ ] **Step 6: Commit**

---

### Task 10: UI Escritório — Diário de Projeto

**Files:**
- Create: `apps/web/src/app/painel/projetos/[id]/portal/diario/page.tsx`
- Create: `apps/web/src/app/painel/projetos/[id]/portal/diario/journal-form.tsx`

- [ ] **Step 1: Create journal form (inline — sem página separada)**
- [ ] **Step 2: Create journal page with list + form**
- [ ] **Step 3: Verify in browser**
- [ ] **Step 4: Commit**

---

### Task 11: UI Escritório — Imagens/3D + Lista de compras

**Files:**
- Create: `apps/web/src/app/painel/projetos/[id]/portal/imagens/page.tsx`
- Create: `apps/web/src/app/painel/projetos/[id]/portal/compras/page.tsx`
- Create: `apps/web/src/components/portal/file-upload.tsx`

- [ ] **Step 1: Create file upload component (Supabase Storage)**
- [ ] **Step 2: Create images page with upload + grid**
- [ ] **Step 3: Create shopping list page**
- [ ] **Step 4: Commit**

---

### Task 12: UI Escritório — Manuais (cliente + obra)

**Files:**
- Create: `apps/web/src/app/painel/projetos/[id]/portal/manual-cliente/page.tsx`
- Create: `apps/web/src/app/painel/projetos/[id]/portal/manual-obra/page.tsx`
- Create: `apps/web/src/app/painel/projetos/[id]/portal/manual-cliente/guide-editor.tsx`

- [ ] **Step 1: Create guide editor component (textarea com save)**
- [ ] **Step 2: Create client manual page**
- [ ] **Step 3: Create construction manual page (reusa guide editor)**
- [ ] **Step 4: Commit**

---

### Task 13: Portal do Cliente — Layout + Visão geral

**Files:**
- Create: `apps/web/src/app/cliente/[projectId]/layout.tsx`
- Modify: `apps/web/src/app/cliente/[projectId]/page.tsx`

- [ ] **Step 1: Create portal layout with section sidebar**

Navigation: Visão geral, Entregas, Diário, Imagens, Compras, Manual, Obra

- [ ] **Step 2: Create overview page**

Show: project name, status, last updates, section shortcuts

- [ ] **Step 3: Commit**

---

### Task 14: Portal do Cliente — Seções read-only

**Files:**
- Create: `apps/web/src/app/cliente/[projectId]/entregas/page.tsx`
- Create: `apps/web/src/app/cliente/[projectId]/diario/page.tsx`
- Create: `apps/web/src/app/cliente/[projectId]/imagens/page.tsx`
- Create: `apps/web/src/app/cliente/[projectId]/compras/page.tsx`
- Create: `apps/web/src/app/cliente/[projectId]/manual/page.tsx`
- Create: `apps/web/src/app/cliente/[projectId]/obra/page.tsx`

- [ ] **Step 1: Entregas page (read-only, filtrado por visibility=client)**
- [ ] **Step 2: Diário page (cronológico, visibility=client)**
- [ ] **Step 3: Imagens page (galeria, visibility=client)**
- [ ] **Step 4: Compras page (listas, visibility=client)**
- [ ] **Step 5: Manual do cliente page**
- [ ] **Step 6: Manual de obra page**
- [ ] **Step 7: Commit**

---

### Task 15: Deploy + smoke test

- [ ] **Step 1: Build web**

Run: `pnpm --filter @prumum/web build`

- [ ] **Step 2: Build + bundle API**

Run: `pnpm --filter @prumum/api build`

- [ ] **Step 3: Deploy web**

Run: `vercel deploy --prod --yes --scope devlabapp`

- [ ] **Step 4: Deploy API**

Run: `VERCEL_PROJECT_ID=prj_aitsttGsw82A1sDECRGscQppJCiA VERCEL_ORG_ID=team_z9nPKY0rpBS5AUzjuQljO0Zd vercel deploy --prod --yes --scope devlabapp`

- [ ] **Step 5: Smoke test**

Verify: `/painel/clientes`, `/painel/projetos`, `/painel/projetos/[id]` all return 200
