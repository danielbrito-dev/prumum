# Design — Adequações para o Piloto (Feedback v1)

**Data:** 2026-04-22
**Status:** Aprovado
**Origem:** Lista de sugestões do escritório piloto após uso da v1.

---

## Contexto

O escritório piloto usou a v1 e listou 6 áreas de melhoria. Algumas já temos parcialmente na v2-beta (fases + kanban + aprovação backend), mas **faltam as peças do dia-a-dia operacional**: tarefas granulares, reuniões, controle de horas, classificação/prioridade de projeto, aprovação visível ao cliente.

Esta spec entra no escopo da **v2** (ainda não lançada) como extensão da evolução do sistema de contratos. Algumas rotinas existentes vão ser adequadas para refletir a realidade do cliente.

---

## Diretrizes gerais

1. **Foco no dia-a-dia operacional** — não adicionar feature sem demanda real
2. **Separação clara:** "entregas" são artefatos pro cliente; "tarefas" são trabalho interno
3. **Reuso:** aproveitar kanban, fases, aprovação já existentes
4. **Portal do cliente enriquecido** — o cliente precisa ver fases aprovadas, materiais e poder aprovar

---

## Modelo mental novo

```
Projeto
|-- tipo (interiores / construção / consultoria / reforma / paisagismo)
|-- prioridade (baixa / média / alta / urgente)
|-- Datas
|   |-- starts_at (início do projeto)
|   |-- construction_starts_at (início da obra) — novo
|   |-- due_at (previsão de entrega)
|-- Fases (já existe) com aprovação do cliente
|-- Tarefas (novo) com responsável, prazo, prioridade, status
|-- Visitas/Reuniões (novo) com data, participantes, ata
|-- Entregas (existe — pro cliente)
|-- Apontamento de horas (novo) — por tarefa ou projeto
```

---

## Sprint 6 — Classificação do projeto

### 6.1 Tipo e prioridade do projeto

**Dor:** Projetos sem classificação — não dá pra filtrar por tipo ou priorizar.

#### Campos novos em `projects`

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `project_type` | text | interiors / construction / consulting / reform / landscaping / other |
| `priority` | text DEFAULT 'medium' | low / medium / high / urgent |
| `construction_starts_at` | date | Data de início da obra (opcional, ≠ starts_at) |

Sem enum formal (text livre) pra permitir catálogo configurável futuro.

#### Backend
- `projects.create` / `update` aceitam os 3 campos
- `projects.list` retorna e permite filtro por `projectType` e `priority`

#### Frontend
- **Cadastro/edição de projeto**: select de tipo (lista fixa), select de prioridade, date input pro início de obra
- **Lista de projetos**: colunas/badges de tipo e prioridade; filtros novos
- **Kanban do dashboard**: cards destacam prioridade visualmente (badge urgente vermelho piscante, alta laranja, etc)

---

## Sprint 7 — Sistema de Tarefas

Este é o **coração do pedido**. Tarefas ≠ entregas:
- **Tarefa** = trabalho interno do time (ex: "Revisar planta de marcenaria", "Aguardar aprovação eletricista")
- **Entrega** = artefato pro cliente (PDF, imagem, etc)

### 7.1 Tabela `tasks`

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid PK | |
| company_id | uuid FK NOT NULL | |
| project_id | uuid FK NOT NULL | |
| stage_id | uuid FK nullable | Vinculada a uma fase do projeto |
| title | text NOT NULL | |
| description | text | |
| assignee_user_id | uuid FK nullable | Responsável (membro do time) |
| priority | text DEFAULT 'medium' | low / medium / high / urgent |
| status | text DEFAULT 'todo' | todo / doing / done / blocked |
| blocked_reason | text | Motivo se status='blocked' |
| due_at | date | |
| sort_order | integer | Ordem dentro da coluna do kanban |
| completed_at | timestamptz | Quando virou done |
| created_by_user_id | uuid FK | |
| created_at / updated_at | | |

**RLS:** padrão `company_id IN current_user_company_ids()`

### 7.2 Backend: `tasks` router
- `list({ companyId, projectId?, assigneeUserId?, status? })`
- `listMine({ companyId })` — tarefas onde `assignee_user_id = ctx.user.id`
- `create({ projectId, companyId, title, description?, stageId?, assigneeUserId?, priority?, dueAt? })`
- `update({ id, companyId, ...patches })` — todos os campos opcionais
- `updateStatus({ id, companyId, status, blockedReason? })` — atalho para mudar status
- `reorder({ id, companyId, sortOrder })` — drag-and-drop
- `delete({ id, companyId })`

### 7.3 Frontend: lista de tarefas dentro do projeto
- Nova rota `/painel/projetos/[id]/tarefas`
- Acessível via novo card no portal do projeto (`/painel/projetos/[id]`)
- Header: filtros por fase, responsável, status, prioridade
- Lista agrupada por fase, ou kanban (toggle no header)
- Cada linha: checkbox (concluir rápido), título, badge status, badge prioridade, responsável (avatar), prazo
- Click na linha abre modal com detalhes completos + editar inline
- Botão "+ Nova tarefa"

### 7.4 Frontend: kanban de tarefas
- Mesma visual do kanban de projetos (já temos no dashboard)
- Colunas fixas: **A Fazer** (todo) / **Em andamento** (doing) / **Concluído** (done) / **Travado** (blocked)
- Cards menores que os de projeto: só título + responsável + prioridade
- Drag-and-drop entre colunas — atualiza status automaticamente
- Status 'blocked' abre modal pedindo motivo

### 7.5 Frontend: "Minhas tarefas" na sidebar
- Novo item na sidebar ou no menu do usuário: `/painel/minhas-tarefas`
- Lista de tarefas onde o usuário logado é `assignee_user_id`
- Agrupado por projeto, ordenado por prioridade + prazo

---

## Sprint 8 — Aprovação no Portal do Cliente

O backend já tem `projectStages.approve` e `requestRevision`. Falta a UI no portal do cliente.

### 8.1 Página de fases no portal do cliente
- Rota: `/cliente/(portal)/[projectId]/fases` (nova)
- Lista de fases visíveis ao cliente (respeita `is_visible_to_client` do `company_stages`)
- Cada fase mostra:
  - Nome + descrição
  - Status (pendente / em andamento / concluído)
  - Status de aprovação (aguardando / aprovado / revisão solicitada)
  - Prazo de aprovação (se tem `approval_deadline`)
  - Botões **Aprovar** e **Solicitar revisão** (quando pendente)
  - Entregas vinculadas à fase (link pra materiais)

### 8.2 Cabeçalho de próximos passos no portal
- No dashboard do cliente, banner destacando:
  - "Sua aprovação está pendente na fase X — aprove até dd/mm"
  - "Próxima entrega prevista: dd/mm"

### 8.3 Notificação por email
- Ao marcar fase como 'done' e `approval_status = 'pending'` → enviar email ao cliente avisando
- Usar `email-templates.ts` existente

---

## Sprint 9 — Reuniões e Visitas

### 9.1 Tabela `meetings`

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid PK | |
| company_id | uuid FK NOT NULL | |
| project_id | uuid FK nullable | Reunião pode ser interna (sem projeto) |
| kind | text DEFAULT 'meeting' | meeting / visit (visita à obra) |
| title | text NOT NULL | |
| scheduled_at | timestamptz NOT NULL | Data + hora |
| duration_minutes | integer | |
| location | text | Endereço ou link da call |
| status | text DEFAULT 'scheduled' | scheduled / done / cancelled |
| summary | text | Resumo do que foi tratado (ata) |
| next_steps | text | Próximos passos |
| created_by_user_id | uuid FK | |
| created_at / updated_at | | |

### 9.2 Tabela `meeting_participants`
- `meeting_id`, `user_id` nullable (membro do time), `client_id` nullable (cliente), `name` text (nome livre pra participante externo)

### 9.3 Backend: `meetings` router
- CRUD padrão (`list`, `create`, `update`, `delete`)
- `list({ companyId, projectId?, kind?, status? })` — ordenado por `scheduled_at DESC`
- `addParticipant({ meetingId, companyId, userId?, clientId?, name? })`
- `removeParticipant({ id, companyId })`
- `upcomingForUser({ companyId })` — próximas reuniões do usuário logado

### 9.4 Frontend
- Nova seção "Reuniões" no detalhe do projeto (`/painel/projetos/[id]/reunioes`)
- Pode ser modal inline ou sub-rota
- Formulário: título, data/hora, duração, local/link, participantes (multi-select de membros + clientes + nomes livres)
- Após realizada: editar resumo + próximos passos
- Lista no dashboard: "Próximas reuniões" (próximas 7 dias)
- Visita à obra = meeting com `kind='visit'` (filtro separado)

---

## Sprint 10 — Time Tracking

### 10.1 Tabela `time_entries`

| Campo | Tipo | Descrição |
|-------|------|-----------|
| id | uuid PK | |
| company_id | uuid FK NOT NULL | |
| project_id | uuid FK NOT NULL | |
| task_id | uuid FK nullable | |
| user_id | uuid FK NOT NULL | Quem trabalhou |
| started_at | timestamptz NOT NULL | |
| ended_at | timestamptz | NULL = timer ativo |
| duration_minutes | integer | Calculado em ended_at OU preenchido manualmente |
| description | text | O que foi feito |
| created_at / updated_at | | |

### 10.2 Backend: `timeEntries` router
- `start({ projectId, companyId, taskId?, description? })` — cria com `started_at = now`, retorna a entry
- `stop({ id, companyId })` — fecha com `ended_at = now`, calcula duração
- `create({ projectId, companyId, taskId?, userId?, startedAt, endedAt?, durationMinutes?, description? })` — apontamento manual
- `list({ companyId, projectId?, userId?, from?, to? })`
- `update({ id, companyId, ...patches })`
- `delete({ id, companyId })`
- `summaryByProject({ companyId, from?, to? })` — total de horas por projeto no período
- `summaryByUser({ companyId, from?, to? })` — total por usuário

### 10.3 Frontend
- **Timer global no header** — botão "Iniciar apontamento" quando não tem entry aberta; badge "Cronometrando..." quando ativo
- **Tela de apontamento** `/painel/apontamentos`:
  - Lista dos últimos apontamentos do usuário
  - Formulário de lançamento manual (dia passado)
  - Filtros: projeto, período
- **Detalhe do projeto**: aba "Horas" com totalizador + lista de apontamentos
- **Dentro de tarefa**: botão "Cronometrar esta tarefa" vincula automaticamente

---

## Sprint 11 — Visitas agendadas (rápido)

Se Sprint 9 já cobre com `kind='visit'`, este sprint é apenas **UX**: adicionar seção dedicada no detalhe do projeto: "Próximas visitas" com botão `+ Agendar visita`. Pula se Sprint 9 deu conta.

---

## Sprint 12 — Adequações à realidade (refatores)

Não são features novas, são **ajustes nas existentes** que o feedback sugere:

### 12.1 Renomear "entregas" para deixar mais claro?
- Hoje "Entregas" no portal do cliente = materiais. Pode virar "Materiais do projeto" ou "Arquivos do projeto" pra não confundir com tarefas
- Decisão UX: validar com piloto antes de mudar label

### 12.2 Próximos passos visíveis no dashboard
- Card fixo no topo do detalhe do projeto: **"Próximos passos"**
- Agrega automaticamente:
  - Próxima reunião/visita
  - Próxima fase pendente de aprovação
  - Tarefas com prazo nos próximos 7 dias
  - Parcelas a vencer em 7 dias

### 12.3 Kanban: filtro por prioridade
- No kanban de projetos (dashboard), botão "Filtrar: todas / alta+urgente / minhas"

### 12.4 Sidebar enxuta
- Organizar por grupo lógico: **Operação** (Projetos, Tarefas, Clientes, Reuniões), **Financeiro**, **Catálogo** (Serviços, Fases, Cômodos, Templates), **Configurações**

---

## Resumo de tabelas novas

| Tabela | Sprint | Descrição |
|--------|--------|-----------|
| — (3 colunas em `projects`) | 6 | `project_type`, `priority`, `construction_starts_at` |
| `tasks` | 7 | Tarefas com assignee/prazo/status/prioridade |
| `meetings` | 9 | Reuniões e visitas |
| `meeting_participants` | 9 | Participantes (user / client / externo) |
| `time_entries` | 10 | Apontamento de horas |

## Routers novos

| Router | Sprint |
|--------|--------|
| `tasks` | 7 |
| `meetings` | 9 |
| `timeEntries` | 10 |

## Rotas novas

| Rota | Sprint |
|------|--------|
| `/painel/projetos/[id]/tarefas` | 7 |
| `/painel/minhas-tarefas` | 7 |
| `/painel/projetos/[id]/reunioes` | 9 |
| `/painel/apontamentos` | 10 |
| `/cliente/[projectId]/fases` | 8 |

---

## Ordem sugerida (priorizada por impacto)

| Sprint | Entregas | Dor resolvida |
|--------|----------|--------------|
| 6 | Tipo + prioridade + início da obra | Classificação/filtragem |
| 7 | **Tarefas** + kanban de tarefas + Minhas tarefas | Coração do pedido |
| 8 | Aprovação de fase no portal cliente | Formaliza decisões |
| 9 | Reuniões + visitas | Registro operacional |
| 10 | Time tracking | Controle de horas |
| 12 | Adequações (próximos passos, sidebar, filtros) | UX/direcionamento |
| 11 | Visitas UX dedicada | Só se necessário |

---

## O que fica fora de escopo (por enquanto)

- Timesheet/faturamento de horas (cobrar por hora trabalhada) — só Sprint 10 faz rastreamento, não fatura
- Notificações push (usar email + UI badge por ora)
- Integrações externas (Google Calendar, iCal) — pode ser v3
- App mobile — web responsivo serve o piloto

---

## Princípios de implementação

1. **Reuso máximo** — kanban, accordion, modais, badges já temos; só reaplicar
2. **UI mínima viável** — pro piloto validar antes de polir
3. **Sem quebrar v2-beta** — migrations aditivas, campos opcionais
4. **Feedback rápido do piloto** — implementar Sprint 6+7+8 antes de seguir
