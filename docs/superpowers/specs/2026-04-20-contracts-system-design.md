# Design — Sistema de Contratos

**Data:** 2026-04-20
**Status:** Aprovado

---

## Visão Geral

Sistema para escritórios de arquitetura criarem, gerenciarem e imprimirem contratos de projeto usando templates customizáveis com variáveis automáticas.

---

## 1. Cômodos do Projeto (subcadastro)

### Tabela: `project_rooms`
Cada projeto pode ter N cômodos (Quarto, Sala, Fachada, Cozinha, etc.).

### Backend: `projectRooms` router
- `list({ projectId, companyId })` — lista cômodos ordenados por sort_order
- `create({ projectId, companyId, name, description? })` — cria cômodo
- `update({ id, companyId, name?, description?, sortOrder? })` — atualiza
- `delete({ id, companyId })` — remove

### Frontend: seção no detalhe do projeto
- Lista de cômodos no `/painel/projetos/[id]` (abaixo do portal)
- Adicionar/remover cômodos inline (sem página separada)
- Drag-and-drop pra reordenar (futuro — por enquanto botões ↑↓)

---

## 2. Templates de Contrato

### Tabela: `contract_templates`
Templates criados pelo escritório com texto e variáveis.

### Variáveis disponíveis

**Dados do escritório:**
- `[empresa_nome]` — nome da empresa
- `[empresa_cnpj]` — CNPJ
- `[empresa_endereco]` — endereço completo
- `[empresa_telefone]` — telefone
- `[empresa_email]` — email

**Dados do cliente:**
- `[cliente_nome]` — nome do contratante
- `[cliente_cpf]` — CPF/documento
- `[cliente_email]` — email
- `[cliente_telefone]` — telefone
- `[cliente_endereco]` — endereço de cobrança completo

**Dados do projeto:**
- `[projeto_nome]` — nome do projeto
- `[projeto_endereco]` — endereço da obra
- `[projeto_comodos]` — lista de cômodos separados por vírgula

**Dados do contrato:**
- `[contrato_valor]` — valor total formatado (R$ X.XXX,XX)
- `[contrato_data]` — data de geração (dd de mês de aaaa)
- `[contrato_cidade]` — cidade do foro

**Dados do responsável (quem cria o contrato):**
- `[responsavel_nome]` — nome do usuário
- `[responsavel_titulo]` — título profissional

### Backend: `contractTemplates` router
- `list({ companyId })` — lista templates ativos
- `create({ companyId, name, content })` — cria template
- `update({ id, companyId, name?, content?, isDefault? })` — atualiza
- `delete({ id, companyId })` — arquiva (status='archived')

### Frontend: `/painel/configuracoes` nova tab "Contratos"
- Lista de templates com nome + preview + ações (editar, duplicar, arquivar)
- Editor: textarea com syntax highlighting das variáveis (ou pelo menos referência)
- Lista de variáveis disponíveis como referência lateral

---

## 3. Contratos (geração)

### Tabela: `contracts`
Contratos gerados a partir de um template, vinculados a projeto + cliente.

### Campos de assinatura digital (preparados pra futuro):
- `signature_provider` — 'docusign', 'clicksign', 'autentique'
- `signature_external_id` — ID no provider
- `signature_status` — 'pending', 'signed', 'declined', 'expired'
- `signature_url` — URL pra assinar
- `signed_at` — data da assinatura

### Backend: `contracts` router
- `list({ companyId, projectId? })` — lista contratos
- `get({ id, companyId })` — detalhe com dados completos
- `create({ companyId, projectId, clientId, templateId, title, value? })` — gera contrato substituindo variáveis
- `update({ id, companyId, title?, content?, status?, value? })` — edita contrato draft
- `delete({ id, companyId })` — remove draft

### Substituição de variáveis (no create):
1. Busca template.content
2. Busca dados: company, client, project, rooms, user
3. Substitui todas as `[variável]` pelos dados reais
4. Salva o content final no contrato

### Frontend: `/painel/projetos/[id]/contratos`
- Nova seção no projeto (ou sub-rota)
- Lista de contratos do projeto com status badges
- "Novo contrato": escolhe template → preview com dados reais → confirmar
- Visualização do contrato com opção de imprimir (CSS print + logo)
- Editar conteúdo de contratos em draft

### Impressão/PDF:
- CSS `@media print` com layout formatado
- Logo do escritório no topo (de `company.logo_url`)
- Cabeçalho com dados do escritório
- Conteúdo do contrato formatado
- Espaço pra assinaturas no final
- Botão "Imprimir" que chama `window.print()`

---

## 4. Implementação — Etapa 1

### O que entra agora:
- [x] Migration (tabelas + RLS + triggers) ✓
- [x] Tipos em @prumum/db ✓
- [x] Router: projectRooms (CRUD) ✓
- [x] Router: contractTemplates (CRUD) ✓
- [x] Router: contracts (CRUD + substituição de variáveis) ✓
- [x] Frontend: cômodos no detalhe do projeto ✓
- [x] Frontend: tab Contratos nas configurações (templates) ✓
- [x] Frontend: seção contratos no projeto (gerar + visualizar + imprimir) ✓

### O que fica pra depois (Etapa 2):
- Integração com assinatura digital (Autentique, ClickSign, etc.)
- Drag-and-drop pra reordenar cômodos
- Editor rich text pro template (WYSIWYG)
- Envio do contrato por email pro cliente
- Contrato visível no portal do cliente
