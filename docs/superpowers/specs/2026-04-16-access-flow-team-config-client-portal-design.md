# Design — Fluxo de Acesso, Equipe, Configurações e Portal do Cliente

**Data:** 2026-04-16
**Status:** Aprovado

---

## 1. Aceitar Convite (`/aceitar/[token]`)

### Layout
Split-screen (mesmo estilo de `/entrar`):
- **Esquerda:** editorial com dados do convite (empresa, quem convidou, papel, tipo)
- **Direita:** form dinâmico

### Fluxo
1. Página chama `trpc.invites.preview(token)` ao carregar
2. Se token inválido/expirado/aceito → tela de erro com mensagem contextual
3. Se válido → mostra dados do convite à esquerda, form à direita:
   - Se e-mail já tem conta: campos email (readonly) + senha → login → `trpc.invites.accept(token)` → redirect
   - Se e-mail não tem conta: campos nome + email (readonly) + senha + confirmar senha → `supabase.auth.signUp` → `trpc.invites.accept(token)` → redirect
4. Redirect após aceitar:
   - Convite `kind=team` → `/painel`
   - Convite `kind=client` → `/cliente`

### Estados de erro
- Token não encontrado → "Convite não encontrado"
- Token expirado → "Este convite expirou. Solicite um novo ao administrador."
- Token já aceito → "Este convite já foi aceito." + link para login

### Backend existente
- `invites.preview` — valida token, retorna dados do convite sem aceitar
- `invites.accept` — aceita convite, cria membership ou client_access

---

## 2. Equipe (`/painel/equipe`)

### Migration
Adicionar `'manager'` ao enum `membership_role`:
```sql
ALTER TYPE public.membership_role ADD VALUE 'manager';
```

### Página de membros (`/painel/equipe/page.tsx`)
- Header: technical-label "EQUIPE" + h1 + botão "Gerenciar convites" (link)
- Breadcrumb + "Voltar ao painel"
- Lista de membros ativos com rows:
  - Avatar placeholder (iniciais coloridas) + nome + email
  - Badge de papel: Owner (brand-primary), Admin (info), Gerente (warning), Membro (neutral)
  - Data de entrada
  - Ações (somente owner/admin):
    - Alterar papel: Select inline com opções permitidas
    - Revogar: modal confirm simples ("Tem certeza?")
- Regras:
  - Owner não aparece com opção de revogar
  - Último owner ativo não pode alterar próprio papel
  - Member não vê ações de gerenciamento

### Backend existente
- `memberships.list` — lista membros da company
- `memberships.changeRole` — altera papel (valida hierarquia)
- `memberships.revoke` — revoga acesso (soft delete, status='revoked')

### Página de convites (`/painel/equipe/convites/page.tsx`)
- Header: technical-label "CONVITES" + h1 + botão "Novo convite" (link)
- Breadcrumb: Painel / Equipe / Convites
- Lista de convites com rows:
  - Email + badge de papel + badge de status (pendente/aceito/expirado/cancelado)
  - Data de criação
  - Ações:
    - Pendente: Reenviar + Cancelar
    - Aceito/Expirado/Cancelado: sem ações
- Reenviar = cancela antigo + cria novo com mesmo email/papel

### Página de novo convite (`/painel/equipe/convites/novo/page.tsx`)
- Form: email (Input) + papel (Select: Membro, Gerente, Administrador) + botão "Enviar convite"
- Após enviar: redirect pra lista de convites com feedback

### Backend existente
- `invites.list` — lista convites da company
- `invites.createTeam` — cria convite de equipe (gera token + URL)
- `invites.cancel` — cancela convite pendente

---

## 3. Configurações (`/painel/configuracoes`)

### Página (`/painel/configuracoes/page.tsx`)
- Header: technical-label "CONFIGURAÇÕES" + h1 "Configurações da empresa"
- Formulário com max-w-640px:
  - Nome da empresa (Input, obrigatório)
  - CNPJ (Input, opcional)
  - Telefone (Input, opcional)
- Permissões:
  - Owner: pode editar e salvar
  - Admin/Gerente/Member: campos read-only com mensagem "Apenas o proprietário pode editar"
- Botão "Salvar alterações" + feedback "Salvo!" com checkmark
- Error card pattern

### Backend existente
- `companies.get` — busca dados da company
- `companies.update` — atualiza (valida ownership)

---

## 4. Portal do Cliente (`/cliente/*`)

### Novos procedures no `clientPortal` router

Cada procedure:
1. Busca `client_access` ativo do usuário
2. Verifica que o projeto pertence ao client vinculado
3. Retorna apenas items com `visibility = 'client'`

```
clientDeliveries(projectId) → project_delivery_items WHERE visibility='client'
clientImages(projectId)     → project_image_items WHERE visibility='client'
clientShopping(projectId)   → project_shopping_items WHERE visibility='client'
clientJournal(projectId)    → project_journal_entries WHERE visibility='client'
clientGuide(projectId, guideType) → project_client_guides WHERE visibility='client'
```

Procedures de assets para download:
```
clientDeliveryAssets(deliveryItemId) → assets do item
clientImageAssets(imageItemId)       → assets do item
clientShoppingAssets(shoppingItemId) → assets do item
clientSignedUrl(storagePath)         → signed URL (1h)
```

### Página home (`/cliente/page.tsx`)
- Lista projetos do cliente via `clientPortal.myClients`
- Cards com nome do projeto + status + link para overview

### Páginas de seção (`/cliente/[projectId]/*`)
Todas read-only, sem ações de edição/exclusão/visibilidade:

- **Entregas:** lista com ícones por tipo, título, categoria, contagem de anexos, download
- **Diário:** timeline agrupada por data (accordion read-only, sem form inline)
- **Imagens:** galeria grid com thumbnails, download
- **Compras:** lista com ícones por tipo, download
- **Manual:** conteúdo do guide renderizado
- **Obra:** conteúdo do guide de obra renderizado

### Layout do cliente
Mantém: header minimalista "Prumum" + sidebar com seções do projeto.

---

## 5. Convite de Cliente para o Portal (`/painel/clientes/[id]/editar`)

### Contexto
Na tela de edição do cliente, o escritório pode convidar o cliente para acessar o portal dele. Usa `invites.createClient(clientId)` que já existe no backend.

### Modelo: 1 cliente → N usuários
Um cliente pode ter múltiplos acessos (ex: marido e esposa acompanhando o projeto). Cada acesso é um registro em `client_access` com um `user_id` distinto vinculado ao mesmo `client_id`.

### Seção "Acesso ao portal" na página de edição do cliente
Abaixo do formulário de dados, separada por `border-t`, uma nova seção:

**Lista de acessos existentes:**
- Cada row: nome do usuário + email + badge de status (ativo/revogado) + data
- Ação por row: "Revogar" (modal confirm simples) — para acessos ativos

**Lista de convites pendentes:**
- Cada row: email + badge âmbar "Pendente" + data de envio
- Ações: "Reenviar" + "Cancelar"

**Botão "Convidar pessoa":**
- Form inline ou modal: campo de email (livre, não precisa ser o email do cadastro do cliente)
- Chama `invites.createClient({ companyId, clientId, email })`
- Após enviar: aparece na lista de convites pendentes
- **Permissão:** qualquer membro da equipe (member, manager, admin, owner) pode convidar. O cliente NÃO pode convidar a si mesmo nem a outros — o convite sempre parte do escritório.

**Estado vazio (sem acessos nem convites):**
- Card dashed: "Nenhuma pessoa tem acesso ao portal deste cliente."
- Botão "Convidar primeira pessoa"

### Emails de convite

**Convite de equipe (membro/gerente/admin):**
- Assunto: "[Nome da empresa] te convidou para a equipe no Prumum"
- Conteúdo direto: quem convidou, qual o papel, botão "Aceitar convite" → `/aceitar/[token]`
- Tom profissional e curto

**Convite de cliente:**
- Assunto: "[Nome do escritório] preparou um espaço exclusivo para você"
- Tom de marketing/onboarding — acolhedor, mostra valor:
  - Parágrafo de boas-vindas: "O escritório X preparou um portal exclusivo para você acompanhar seu projeto"
  - O que o cliente pode ver: fotos da obra, entregas, materiais visuais, listas de compras, diário do projeto
  - Como funciona: "Basta clicar no botão abaixo para criar sua conta e acessar"
  - Botão CTA: "Acessar meu portal" → `/aceitar/[token]`
  - Rodapé: logo Prumum + "Enviado por [nome do escritório] via Prumum"
- Esse email é o primeiro contato do cliente com o produto — deve funcionar como material de marketing do escritório e do Prumum

### Envio de emails
- **Provider:** Resend (já configurado com domínio Prumum). Env var `RESEND_API_KEY`.
- Instalar `resend` no `apps/api` e criar serviço de envio
- Templates em HTML inline (não precisa de engine de template — são 2 emails)
- Envio disparado pelo backend no momento do `invites.createTeam` e `invites.createClient`

### Backend existente
- `invites.createClient` — cria convite tipo client com token
- `invites.cancel` — cancela convite pendente

### Backend necessário
- Novo procedure `clients.listAccess({ clientId, companyId })` — retorna lista de `client_access` (com dados do user: nome, email) + convites pendentes do tipo client para este clientId
