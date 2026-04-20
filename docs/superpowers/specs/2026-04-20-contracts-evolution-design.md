# Design — Evolucao do Sistema de Contratos

**Data:** 2026-04-20
**Status:** Aprovado

---

## Visao Geral

Evoluir o sistema de contratos de um gerador de documentos para um **instrumento operacional e financeiro** completo. Baseado na analise de um contrato real de escritorio de arquitetura, foram identificados 14 entregaveis independentes organizados em 3 grupos (financeiro, operacao, gestao contratual), priorizados para gerar valor incremental cruzando diferentes dores a cada sprint.

**Referencia:** contrato real em `docs/contrato/llmcontrato.txt`

---

## Modelo mental

```
Contrato
|-- Servicos contratados (selecionados do catalogo)
|-- Parcelas (contas a receber)
|   |-- Parcela 1: R$ X (sinal, venc. dd/mm) -- pago/pendente/vencido
|   |-- Parcela 2: R$ X (30 dias)
|   +-- Parcela N...
|-- Fases do projeto (vinculadas a servicos)
|   |-- Fase 1: Conceitual -- servicos: Briefing, 3D, Layout
|   |   |-- Entregas vinculadas
|   |   +-- Aprovacao do cliente
|   |-- Fase 2: Tecnico -- servicos: Plantas, Eletrica...
|   +-- Fase N...
|-- Aditivos (mudancas de escopo pos-aprovacao)
+-- Ciclo de vida (duracao, pausa, rescisao, renovacao)
```

---

## Sprint 1 — Fundacao (Catalogo + Parcelas + Automacao basica)

### 1.1 Catalogo de Servicos

**Dor:** Escritorio nao tem lugar pra cadastrar o que oferece.

#### Tabela: `services`

| Campo | Tipo | Descricao |
|-------|------|-----------|
| id | uuid PK | |
| company_id | uuid FK nullable | NULL = servico do sistema |
| name | text NOT NULL | Ex: "Modelo 3D", "Planta de Layout" |
| description | text | Descricao curta |
| category | text | Ex: "PROJETO", "CONSULTORIA", "DETALHAMENTO" |
| default_price | numeric(12,2) | Preco sugerido (pode ser ajustado no contrato) |
| sort_order | integer DEFAULT 0 | Ordem de exibicao |
| status | text DEFAULT 'active' | active, archived |
| created_at | timestamptz | |
| updated_at | timestamptz | |

**RLS:** Mesmo padrao de `contract_templates` — servicos do sistema (company_id IS NULL) visiveis para todos + servicos da empresa filtrados por `current_user_company_ids()`.

#### Servicos padrao do sistema (seed)

Categoria PROJETO:
- Briefing
- Modelo 3D (Caderno de perspectivas e Tour 360)
- Planta de Levantamento
- Planta de Layout
- Planta de Obra
- Planta Proposta
- Planta de Revestimentos
- Planta de Tintas
- Planta de Paginacao de Piso e Parede
- Planta de Pontos Eletricos
- Planta de Forro e Iluminacao
- Planta de Circuitos de Iluminacao
- Planta de Pontos Hidraulicos
- Detalhamento de Marcenaria
- Detalhamento de Marmoraria

Categoria CONSULTORIA:
- Quantitativos de materiais
- Planilha de tintas e texturas
- Lista de orcamentos com lojas parceiras
- Lista de aquisicoes de compras complementares
- Solicitacoes de orcamentos junto a fornecedores

#### Backend: `services` router
- `list({ companyId })` — retorna servicos do sistema + da empresa, ordenados por category + sort_order
- `create({ companyId, name, description?, category?, defaultPrice? })` — cria servico da empresa
- `update({ id, companyId, name?, description?, category?, defaultPrice?, sortOrder? })` — atualiza (apenas servicos da empresa)
- `archive({ id, companyId })` — soft delete (apenas servicos da empresa)

#### Frontend: tab "Servicos" nas configuracoes
- Nova tab ao lado de "Contratos"
- Lista de servicos agrupados por categoria
- Servicos do sistema com badge "Sistema" (read-only)
- Servicos da empresa com acoes (editar, arquivar)
- Botao "+ Novo servico"
- Formulario: nome, descricao, categoria (ComboboxCreatable), preco padrao

---

### 1.3 Contas a Receber do Contrato

**Dor:** Escritorio nao sabe quanto tem a receber por projeto.

#### Tabela: `contract_installments`

| Campo | Tipo | Descricao |
|-------|------|-----------|
| id | uuid PK | |
| contract_id | uuid FK NOT NULL | Contrato pai |
| company_id | uuid FK NOT NULL | Denormalized pra RLS |
| description | text NOT NULL | Ex: "Sinal", "Parcela 2", "Parcela 3" |
| value | numeric(12,2) NOT NULL | Valor da parcela |
| due_date | date NOT NULL | Vencimento |
| status | text DEFAULT 'pending' | pending, paid, overdue |
| paid_at | date | Data do pagamento efetivo |
| payment_method | text | pix, boleto, transferencia, cartao |
| notes | text | Observacoes |
| sort_order | integer DEFAULT 0 | Ordem |
| created_at | timestamptz | |
| updated_at | timestamptz | |

**RLS:** `company_id IN (SELECT current_user_company_ids())`

#### Backend: `contractInstallments` router
- `list({ contractId, companyId })` — parcelas do contrato ordenadas por sort_order
- `listByCompany({ companyId, status? })` — todas as parcelas da empresa (filtro por status: pending, paid, overdue)
- `create({ contractId, companyId, description, value, dueDate })` — cria parcela
- `update({ id, companyId, description?, value?, dueDate?, status?, paidAt?, paymentMethod?, notes? })` — atualiza
- `delete({ id, companyId })` — remove (apenas pending)
- `summary({ companyId })` — totais: a receber, vencido, recebido no mes

#### Frontend: secao "Parcelas" no detalhe do contrato
- Abaixo do conteudo do contrato, secao com lista de parcelas
- Cada parcela: descricao, valor, vencimento, status (badge colorido)
- Botao "+ Adicionar parcela"
- Formulario inline: descricao, valor, data vencimento
- Atalho: "Dividir em N parcelas iguais" — input valor total + numero de parcelas + data inicial + intervalo (30/60/90 dias)

---

### 2.3 Contrato Assinado -> Projeto Ativo

**Dor:** Tem que mudar status manualmente em dois lugares.

#### Logica no backend
No `contracts.update`, quando `status` muda para `signed`:
1. Buscar o `project_id` do contrato
2. Se o projeto esta em `draft`, atualizar para `active`
3. Registrar `sent_at` quando muda para `sent`
4. Registrar `signed_at` quando muda para `signed`

No `contracts.update`, quando `status` muda para `cancelled`:
1. Se o projeto so tem esse contrato ativo, manter status do projeto (nao reverter automaticamente)

#### Frontend
- Ao mudar status do contrato na lista, mostrar toast: "Contrato assinado. Projeto atualizado para Ativo."
- Badge do projeto na lista atualiza em tempo real via cache invalidation

---

## Sprint 2 — Contrato inteligente (Servicos no contrato + Pagamento + Duracao)

### 1.2 Selecionar Servicos no Contrato

**Dor:** Contrato nao reflete os servicos reais contratados.

#### Tabela: `contract_services`

| Campo | Tipo | Descricao |
|-------|------|-----------|
| id | uuid PK | |
| contract_id | uuid FK NOT NULL | |
| service_id | uuid FK NOT NULL | Servico do catalogo |
| company_id | uuid FK NOT NULL | Denormalized pra RLS |
| custom_name | text | Override do nome (se quiser personalizar) |
| custom_price | numeric(12,2) | Preco especifico neste contrato |
| sort_order | integer DEFAULT 0 | |

**RLS:** `company_id IN (SELECT current_user_company_ids())`

#### Mudancas no fluxo de geracao do contrato

No formulario "Novo contrato":
1. Apos selecionar template, aparece lista de servicos com checkboxes
2. Servicos agrupados por categoria (PROJETO, CONSULTORIA, DETALHAMENTO)
3. Ao marcar um servico, pode ajustar o preco (default vem do catalogo)
4. Nova variavel `[contrato_servicos]` que gera lista formatada dos servicos selecionados

#### Substituicao da variavel `[contrato_servicos]`
```
PROJETO DE REFORMA:
* Briefing
* Modelo 3D (Caderno de perspectivas e Tour 360)
* Planta de Layout
* Planta de Obra
* Planta de Revestimentos
* Planta de Pontos Eletricos
* Detalhamento de Marcenaria

CONSULTORIA:
* Quantitativos de materiais
* Lista de orcamentos com lojas parceiras
```

#### Backend
- Adicionar `serviceIds` opcional no `contracts.create` — array de `{ serviceId, customPrice? }`
- Apos criar contrato, inserir em `contract_services`
- Na substituicao de variaveis, buscar servicos do contrato e formatar

---

### 1.5 Registrar Pagamento Manual

**Dor:** Nao tem como registrar que o cliente pagou.

#### Frontend: acao na parcela
- Botao "Registrar pagamento" em cada parcela pendente/vencida
- Modal: data do pagamento (default hoje), metodo (PIX, Boleto, Transferencia, Cartao), observacao
- Ao confirmar: atualiza status para `paid`, registra `paid_at` e `payment_method`
- Badge muda de "Pendente"/"Vencido" para "Pago" (verde)

#### Vencimento automatico
- Cron ou check no `listByCompany`: parcelas com `due_date < today` e `status = 'pending'` retornam como `overdue` no frontend (sem alterar o banco — calculo em tempo real)

---

### 3.1 Duracao e Vencimento do Contrato

**Dor:** Contrato nao tem prazo, ninguem sabe quando vence.

#### Campos novos em `contracts`

| Campo | Tipo | Descricao |
|-------|------|-----------|
| starts_at | date | Data de inicio (default: data de criacao) |
| expires_at | date | Data de vencimento (ex: starts_at + 18 meses) |
| duration_months | integer | Duracao em meses (preenche expires_at automaticamente) |

#### Frontend
- Campos no formulario de novo contrato: "Duracao" (select: 6, 12, 18, 24 meses ou personalizado)
- No detalhe do contrato: badge com dias restantes
- Na lista de contratos: indicador visual quando falta < 30 dias pro vencimento
- Variavel `[contrato_duracao]` — ex: "18 (dezoito) meses"

---

## Sprint 3 — Operacao (Servicos em fases + Aprovacao + Dashboard)

### 2.1 Vincular Servicos a Fases do Projeto

**Dor:** Fases do projeto nao tem relacao com o que sera entregue.

#### Tabela: `project_stage_services`

| Campo | Tipo | Descricao |
|-------|------|-----------|
| id | uuid PK | |
| stage_id | uuid FK NOT NULL | Fase do projeto |
| service_id | uuid FK NOT NULL | Servico do catalogo |
| company_id | uuid FK NOT NULL | |

#### Mudancas no frontend de fases
- Ao criar/editar uma fase do projeto, campo multi-select de servicos
- Cada fase mostra os servicos vinculados como chips
- Exemplo: Fase "Conceitual" → Briefing, Modelo 3D, Planta de Layout

---

### 2.4 Aprovacao de Fase pelo Cliente

**Dor:** Cliente aprova por WhatsApp, sem registro no sistema.

#### Campos novos em `project_stages`

| Campo | Tipo | Descricao |
|-------|------|-----------|
| approval_status | text DEFAULT 'pending' | pending, approved, revision_requested |
| approval_deadline | date | Data limite pra aprovacao (5 dias apos entrega) |
| approved_at | timestamptz | Quando o cliente aprovou |
| approved_by_user_id | uuid FK | Qual usuario aprovou |

#### Backend
- `projectStages.approve({ stageId, companyId })` — cliente aprova (verificar `client_access`)
- `projectStages.requestRevision({ stageId, companyId, notes })` — cliente pede revisao
- Ao aprovar: se fase seguinte existe, calcular `approval_deadline` dela baseado no prazo

#### Frontend — portal do cliente
- Na pagina de fases do projeto, botao "Aprovar fase" + "Solicitar revisao"
- Badge de status: "Aguardando aprovacao", "Aprovado", "Revisao solicitada"
- Timer visual: "Faltam 3 dias para o prazo de aprovacao"

#### Frontend — painel do escritorio
- Na lista de fases, coluna de aprovacao com status
- Destaque visual quando prazo esta proximo ou vencido

---

### 1.4 Dashboard Financeiro Basico

**Dor:** Escritorio nao tem visao financeira rapida.

#### Cards no painel principal (`/painel`)
- **A receber este mes:** soma das parcelas pendentes com vencimento no mes atual
- **Vencido:** soma das parcelas vencidas (due_date < hoje e status != paid)
- **Recebido este mes:** soma das parcelas pagas no mes atual
- **Total em contratos ativos:** soma dos valores de contratos com status != cancelled

#### Backend
- Usar o endpoint `contractInstallments.summary({ companyId })` ja definido em 1.3

#### Frontend
- 4 cards no topo do dashboard, ao lado dos cards existentes
- Icones e cores: a receber (azul), vencido (vermelho), recebido (verde), total (neutro)

---

## Sprint 4 — Rastreabilidade (Entregas vinculadas + Progresso + Aditivos)

### 2.2 Vincular Entregas a Servicos/Fases

**Dor:** Entrega avulsa, sem contexto de qual fase/servico pertence.

#### Campo novo em `project_delivery_items`

| Campo | Tipo | Descricao |
|-------|------|-----------|
| stage_id | uuid FK nullable | Fase a qual pertence |
| service_id | uuid FK nullable | Servico a qual pertence |

#### Frontend
- No formulario de nova entrega, campo opcional "Fase" (select das fases do projeto) e "Servico" (select dos servicos da fase)
- Na listagem de entregas, filtro por fase
- Na visualizacao de uma fase, lista de entregas vinculadas

---

### 2.5 Progresso Automatico do Projeto

**Dor:** Nao tem visao de andamento do projeto.

#### Logica
- Progresso = (fases com status 'done') / (total de fases) * 100
- Quando todas as fases estao 'done' E todas as parcelas estao 'paid': sugerir marcar projeto como 'completed'
- Barra de progresso visual no detalhe do projeto e na lista

#### Frontend
- Barra de progresso no card do projeto (detalhe + lista)
- Formato: "3 de 5 fases concluidas (60%)"
- Quando 100%: toast sugerindo concluir o projeto

---

### 3.3 Aditivo Contratual

**Dor:** Mudancas de escopo nao ficam registradas.

#### Tabela: `contract_addenda`

| Campo | Tipo | Descricao |
|-------|------|-----------|
| id | uuid PK | |
| contract_id | uuid FK NOT NULL | Contrato original |
| company_id | uuid FK NOT NULL | |
| title | text NOT NULL | Ex: "Aditivo 1 - Alteracao cozinha" |
| description | text | Descricao da mudanca |
| additional_value | numeric(12,2) | Valor cobrado a mais |
| change_type | text NOT NULL | minor (ajuste), major (rescopo) |
| status | text DEFAULT 'draft' | draft, approved, cancelled |
| created_at | timestamptz | |

**RLS:** padrao company_id

#### Backend: `contractAddenda` router
- CRUD basico
- Ao criar aditivo com `additional_value`, opcao de gerar parcela automatica em `contract_installments`

#### Frontend
- Secao "Aditivos" no detalhe do contrato (abaixo das parcelas)
- Botao "+ Novo aditivo"
- Formulario: titulo, descricao, tipo (menor/maior), valor adicional
- Badge de status
- Checkbox "Gerar parcela de cobranca" — cria installment automaticamente

---

## Sprint 5 — Gestao contratual (Congelar + Rescisao)

### 3.2 Congelar/Pausar Contrato

**Dor:** Nao tem como pausar sem perder controle.

#### Campos novos em `contracts`

| Campo | Tipo | Descricao |
|-------|------|-----------|
| paused_at | date | Data do congelamento |
| pause_reason | text | Motivo |
| max_pause_months | integer DEFAULT 5 | Limite de pausa |

#### Logica
- Ao pausar: status muda para `on_hold`, projeto muda para `paused`
- Ao retomar: status volta para o anterior, projeto volta para `active`
- Se pausa > 5 meses: alerta de que contrato precisa ser reajustado (nao bloqueia, apenas avisa)

#### Frontend
- Botao "Pausar contrato" no detalhe (apenas contratos active/signed)
- Modal: motivo da pausa
- Badge "Em espera" com contador de dias pausado
- Alerta amarelo quando se aproxima do limite de 5 meses

---

### 3.4 Rescisao com Calculo de Multa

**Dor:** Rescisao e manual, esquece da multa.

#### Logica
- Ao mudar status do contrato para `rescinded`:
  1. Calcular 10% do valor total (`contracts.value`)
  2. Mostrar valor da multa no modal de confirmacao
  3. Opcao de gerar parcela automatica com a multa
  4. Projeto muda para `archived`

#### Frontend
- Botao "Rescindir contrato" (apenas contratos active/signed)
- Modal com aviso: "A rescisao implica multa de 10% (R$ X.XXX,XX). Deseja gerar uma cobranca?"
- Checkbox: "Gerar parcela de multa"
- Ao confirmar: contrato `rescinded`, parcela criada se marcou, projeto `archived`

---

## Resumo de tabelas novas

| Tabela | Sprint | Descricao |
|--------|--------|-----------|
| `services` | 1 | Catalogo de servicos (sistema + empresa) |
| `contract_installments` | 1 | Parcelas / contas a receber |
| `contract_services` | 2 | Servicos selecionados no contrato |
| `project_stage_services` | 3 | Vinculo servico-fase |
| `contract_addenda` | 4 | Aditivos contratuais |

## Campos novos em tabelas existentes

| Tabela | Campo | Sprint |
|--------|-------|--------|
| `contracts` | `starts_at`, `expires_at`, `duration_months` | 2 |
| `contracts` | `paused_at`, `pause_reason`, `max_pause_months` | 5 |
| `project_stages` | `approval_status`, `approval_deadline`, `approved_at`, `approved_by_user_id` | 3 |
| `project_delivery_items` | `stage_id`, `service_id` | 4 |

## Variaveis novas no template de contrato

| Variavel | Sprint | Descricao |
|----------|--------|-----------|
| `[contrato_servicos]` | 2 | Lista formatada dos servicos contratados por categoria |
| `[contrato_duracao]` | 2 | Ex: "18 (dezoito) meses" |
| `[contrato_parcelas]` | 1 | Resumo das parcelas (valor x N parcelas) |

---

## Ordem de implementacao

| Sprint | Entregas | Grupos tocados |
|--------|----------|---------------|
| 1 | 1.1 (catalogo servicos) + 1.3 (parcelas) + 2.3 (contrato→projeto) | G1 + G2 |
| 2 | 1.2 (servicos no contrato) + 1.5 (registrar pagamento) + 3.1 (duracao) | G1 + G3 |
| 3 | 2.1 (servicos→fases) + 2.4 (aprovacao cliente) + 1.4 (dashboard) | G2 + G1 |
| 4 | 2.2 (entregas→servicos) + 2.5 (progresso auto) + 3.3 (aditivos) | G2 + G3 |
| 5 | 3.2 (congelar) + 3.4 (rescisao) | G3 |

Cada sprint entrega valor em pelo menos 2 grupos diferentes, resolvendo dores distintas.
