# Prumum — Padrões de Páginas CRUD

## Objetivo
Documentar os padrões de UX, componentes e estrutura de código usados nas páginas de listagem, criação e edição do Prumum. Este documento serve como template para criar novas telas seguindo a mesma linguagem.

Referência implementada: `/painel/projetos/[id]/portal/entregas/`

---

# 1. Página de Listagem

## Estrutura visual

```
← Voltar ao projeto                             (link topo-direita)

Projetos / d83e1620 / Entregas                   (breadcrumb)

ENTREGAS                                         (technical-label)
Entregas do projeto                              (h1 display 28px)
Descrição da seção.                              (subtítulo 14px secondary)
                                          [Nova entrega]  (botão primário)

[Todos ▼]  [Buscar por título ou categoria…]     (filtros: Select + Input)

┌──────────────────────────────────────────────────────────┐
│ [📕]  Projeto executivo    MARCENARIA   [✓ Cliente] ✏️ 🗑️ │
│       PDF · 16 abr. 2026 · 📎 3                          │
├──────────────────────────────────────────────────────────┤
│ [📊]  Lista de materiais   ELÉTRICA    [— Interno] ✏️ 🗑️ │
│       Planilha · 15 abr. 2026                            │
└──────────────────────────────────────────────────────────┘

         [← Anterior]   [1]  2  3   [Próximo →]           (paginação)
1–5 de 12 entregas                  Por página: [5] 10 20 50
```

## Componentes e padrões

### Header
- `technical-label` (mono uppercase tracking 0.16em) como eyebrow
- `h1` em `font-display` 28px semibold tracking-tight
- Subtítulo em 14px `text-secondary`
- Botão primário alinhado à direita (usar `ButtonLink` pra navigation)

### Breadcrumb
- Texto 13px `text-tertiary`, links com `hover:text-primary`
- Separados por `/`
- IDs truncados com `.slice(0, 8)`

### Botão "Voltar"
- Topo direita, alinhado com breadcrumb
- Texto 13px com ícone de seta ← (anima `translate-x -0.5` no hover)
- Link pra página pai (ex: detalhe do projeto)

### Filtros
- Ordem: Select de filtro categórico PRIMEIRO, Input de busca DEPOIS
- Select usa `<Select>` do `@prumum/ui` (não nativo)
- Placeholder do Select em `text-tertiary` (cor cinza, como Input)
- Filtros combinam (AND): status + texto simultâneo
- Reset da página pra 1 quando filtro muda

### Lista (rows)
- Container: `border-t` no topo, cada row com `border-b`
- Hover: `pl-0 → pl-1` transition 150ms
- Layout: flex justify-between
  - **Esquerda**: ícone tipo (caixa 36×36 colorida) + conteúdo (título + subtítulo)
  - **Direita**: badges + ações

### Ícones por tipo de conteúdo
Cada tipo tem cor própria — destaque visual num layout sóbrio:

| Tipo | Label | Cor ícone | Cor fundo |
|---|---|---|---|
| file | ARQ | `neutral-600` | `neutral-200` |
| image | IMG | `info-500` | `info-100` |
| pdf | PDF | `error-500` | `error-500 14%` |
| spreadsheet | XLS | `success-500` | `success-100` |
| link | URL | `warning-500` | `warning-100` |
| rich_text | TXT | `brand-accent` | `brand-accent 14%` |

### Badges
- **Categoria**: pill outline terracotta, uppercase, tracking 0.06em, font-semibold 10px
- **Visibilidade**: pill clicável
  - Cliente: `success-100` bg + `success-700` text + checkmark ✓
  - Interno: `brand-accent 15%` bg + `brand-accent` text + traço —
  - Clicar abre modal de confirmação antes de alterar

### Ações por row
- **Editar** (lápis): `h-8 w-8`, hover `bg-surface-subtle`
- **Excluir** (lixeira): `h-8 w-8`, hover `bg-error-100 text-error-700`

### Contagem de anexos
- No subtítulo: `· 📎 3` (clip + número) em `text-secondary`
- Só aparece quando > 0
- Dados vêm de endpoint `countByDelivery` (contagem agrupada)

### Paginação
```
Linha 1 (centro): [← Anterior]  números  [Próximo →]
Linha 2 (cantos): "1–5 de 12 entregas"   Por página: [5] 10 20 50
```
- Anterior/Próximo: botões com borda + texto + seta animada
- Números: pills, ativa em brand-primary
- Por página: pills pequenas (h-6), ativa em brand-primary
- Default: 5 por página
- Separados do conteúdo por `border-t pt-4`
- Sempre visível (desabilitado quando 1 página só)
- Reset pra página 1 ao mudar filtro ou perPage

### Modais de confirmação
- **Visibilidade**: backdrop blur + card radius-xl + ícone contextual (check verde ou X terracotta) + texto explicativo + Cancelar/Confirmar
- **Exclusão**: backdrop blur + card + ícone lixeira vermelho + input de confirmação (digitar nome do item) + botão "Excluir permanentemente" em `error-500` vermelho. Botão desabilitado até nome bater (case-insensitive)

### Estados
- **Loading**: skeleton pulse (4 rows com retângulos animados)
- **Vazio**: card dashed border + texto + CTA
- **Filtro sem resultado**: card dashed menor + "Nenhum X encontrado com esses filtros."

---

# 2. Página de Criação / Edição

## Estrutura visual (com tabs)

```
Projetos / d83e1620 / Entregas / Nova            (breadcrumb)

Nova entrega                                      (h1 display 28px)
Cadastre um material ou documento.                (subtítulo 14px)

[Informações 📝]  [Anexos 📎 (3)]                 (tabs)
─────────────────────────────────────────────

(conteúdo da tab ativa)

─────────────────────────────────────────────
[Criar entrega]  [Cancelar]                       (ações no final)
```

## Tabs (`<Tabs>` do @prumum/ui)
- Tab ativa: texto primary + underline 2px brand-primary
- Tab inativa: texto tertiary, hover secondary
- Cada tab tem ícone SVG + label + badge opcional (contagem)
- Badge: pill com número, brand-primary quando ativo

## Tab Informações
- Campos com `<Label>` + `<Input>` / `<Select>` / `<ComboboxCreatable>` / `<VisibilityToggle>`
- Obrigatórios marcados com `*` no label
- Opcionais com `<span text-tertiary text-11px>opcional</span>`
- Textarea: mesmas classes do Input (radius-md, border, focus:border-focus)
- Grid `md:grid-cols-2` pra campos curtos lado a lado (ex: categoria + tipo)
- Max width: `640px`
- Gap entre campos: `gap-5` (dentro da seção) ou `gap-6` (entre form e footer)

## Tab Anexos
- **Arquivos salvos** (só no edit): lista com ícone tipo (ARQ/PDF/IMG...), nome clicável (signed URL), data, botões download ⬇️ + remover ✕
- **Upload**: componente `<FileUpload>` com fila
  - Drag & drop + click, múltiplos
  - Fila mostra preview (imagens) ou ícone + nome + tamanho
  - Remover da fila antes de enviar
  - Arquivos só sobem ao clicar "Salvar e enviar X anexos"
  - Rollback se falhar o registro do asset
- **Link externo** (só no edit): Input + botão "Adicionar", Enter funciona
- Links são salvos instantaneamente (não entram na fila)

## Botão de ação principal
- Texto muda conforme contexto:
  - Sem arquivos na fila: `Criar entrega` (create) ou `Salvar alterações` (edit)
  - Com arquivos: `Salvar e enviar X anexo(s)`
- Loading: `Salvando…`

## Fluxo de salvamento
1. Valida campos (título min 2 chars)
2. Cria ou atualiza no banco
3. Se tem arquivos na fila → sobe pro Storage → registra como assets
4. Se falha no registro → rollback (remove do Storage)
5. Redireciona pra listagem

## Categoria (`<ComboboxCreatable>`)
- Busca categorias já usadas na company (endpoint `listCategories`)
- Digitar filtra sugestões
- Pode criar nova: `+ Criar NOME` (com ícone + terracotta, separado por hairline)
- Sempre `toUpperCase()` no backend (create + update)

## Unicidade de título
- Constraint `UNIQUE (project_id, title)` no banco
- Backend trata erro: "Já existe uma entrega com esse título neste projeto."
- Erros técnicos nunca chegam pro frontend (sanitizados)

## Erro
- Card com borda `error-500/30` + bg `error-100` + ícone circle-exclamation + texto `error-700`

---

# 3. Componentes reutilizáveis

| Componente | Pacote | Uso |
|---|---|---|
| `<Button>` | `@prumum/ui` | Ações primárias, secundárias, ghost, destructive |
| `<Input>` | `@prumum/ui` | Campos de texto |
| `<Select>` | `@prumum/ui` | Dropdowns estilizados (substitui `<select>` nativo) |
| `<DateInput>` | `@prumum/ui` | Datas em formato BR (dd/mm/aaaa) |
| `<Combobox>` | `@prumum/ui` | Search + select (ex: selecionar cliente) |
| `<ComboboxCreatable>` | `@prumum/ui` | Search + select + criar novo (ex: categorias) |
| `<Tabs>` | `@prumum/ui` | Abas com ícone + badge |
| `<Badge>` | `@prumum/ui` | Pills com tones (neutral/brand/success/warning/error/info) |
| `<Label>` | `@prumum/ui` | Labels de campo |
| `<Reveal>` | `@/components/site/reveal` | Scroll-triggered fade-up |
| `<VisibilityToggle>` | `@/components/portal/visibility-toggle` | Toggle interno/cliente |
| `<FileUpload>` | `@/components/portal/file-upload` | Upload com fila, ref pra trigger externo |
| `<DeliveryEditor>` | `@/components/portal/delivery-editor` | Editor completo com tabs (template pra futuras telas) |
| `<AddressFields>` | `@/components/forms/address-fields` | Endereço estruturado com CEP auto-fill |

---

# 4. Padrões de Backend (tRPC)

## Estrutura de router
```typescript
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, authedProcedure } from '../trpc';
import { requireCompanyRole } from '../authz';

export const xyzRouter = router({
  list: authedProcedure.input(z.object({ companyId, projectId })).query(...),
  create: authedProcedure.input(createInput).mutation(...),
  update: authedProcedure.input(updateInput).mutation(...),
  delete: authedProcedure.input(z.object({ id, companyId })).mutation(...),
});
```

## Padrões
- Sempre `requireCompanyRole(ctx.supabase, input.companyId)` no início
- Updates usam spread condicional: `{ ...(input.x !== undefined && { x: input.x }) }`
- Erros de unique constraint: checar `message.includes('unique')`, `includes('duplicate')` ou `code === '23505'` → mensagem amigável em PT-BR
- Nunca expor mensagem de erro técnico pro frontend
- Delete que tem assets no Storage: buscar paths antes, remover do Storage, depois deletar do banco (cascade cuida do DB)
- Categorias: `toUpperCase()` no create e update
- Cache invalidation: `utils.xyz.list.invalidate()` no `onSuccess` das mutations

---

# 5. Regras de UX

1. **Sobriedade ≠ austeridade**: ícones e cores por tipo se destacam MAIS num layout limpo
2. **Ações destrutivas**: sempre modal de confirmação (visibilidade = confirm simples, exclusão = digitar nome)
3. **Botão de excluir**: vermelho (`error-500`), texto "Excluir permanentemente"
4. **Filtros combinam**: AND entre todos os filtros ativos
5. **Paginação**: default 5 por página, sempre visível
6. **Arquivos**: fila local → só sobe ao salvar → rollback se falhar
7. **Links**: salvos instantaneamente (sem fila)
8. **Cache**: invalidar queries relevantes no onSuccess de toda mutation
9. **Redirect**: após salvar, sempre voltar pra listagem
10. **Erros**: card visual com ícone, nunca texto solto
