# Prumum v2.0 — Release Notes

**Data:** 2026-04-21
**Branch:** `feat/client-portal-and-crud`
**Commits:** 77 | **Arquivos:** 163 | **Linhas:** +28.584

---

## Sistema de Contratos

### Contratos com templates e variaveis automaticas
- Templates de contrato customizaveis com 18 variaveis (empresa, cliente, projeto, comodos, valor, data, responsavel)
- Template padrao do sistema disponivel para todas as empresas
- Geracao de contrato com substituicao automatica de variaveis
- UI diferenciada inspirada em contratos profissionais: header branded, boxes das partes, cards de resumo, clausulas com badges numerados
- Impressao otimizada para A4 com CSS @media print + cores preservadas

### Comodos do projeto
- Subcadastro de comodos (Sala, Cozinha, Quarto, etc.) no detalhe do projeto
- Adicionar, editar, remover inline com chips visuais
- Comodos aparecem automaticamente no contrato via variavel `[projeto_comodos]`

### Catalogo de servicos
- Servicos padrao do sistema: 15 de PROJETO + 5 de CONSULTORIA (baseados em contrato real de escritorio)
- Escritorio pode criar servicos proprios com nome, descricao, categoria e preco padrao
- Tab "Servicos" nas configuracoes com listagem agrupada por categoria
- Servicos do sistema com badge "Sistema" (read-only)

### Servicos no contrato
- Ao gerar contrato, selecionar quais servicos entram (checkboxes agrupados por categoria)
- Nova variavel `[contrato_servicos]` lista os servicos selecionados formatados
- Preco ajustavel por contrato (default vem do catalogo)

### Contas a receber / Parcelas
- Parcelas vinculadas ao contrato com valor, vencimento e status
- Criar parcela individual ou dividir em N parcelas iguais (sinal + parcelas com intervalo configuravel)
- Registrar pagamento com data, metodo (PIX, Boleto, Transferencia, Cartao) e observacao
- Status automatico: parcelas vencidas marcadas como "Vencido" em tempo real
- Totalizador: X de Y pagas, valor total

### Duracao e vencimento
- Duracao do contrato: 6, 12, 18 ou 24 meses
- Calculo automatico de data de vencimento
- Badge de vencimento na lista e no detalhe ("Vence em X dias" / "Vencido ha X dias")
- Variaveis `[contrato_duracao]`, `[contrato_inicio]`, `[contrato_vencimento]`

### Aditivos contratuais
- Registrar aditivos (mudancas de escopo) vinculados ao contrato
- Tipos: Ajuste (menor) ou Rescopo (maior)
- Valor adicional com opcao de gerar parcela de cobranca automaticamente
- Lista com badges de status (Rascunho, Aprovado, Cancelado)

### Automacao contrato → projeto
- Contrato assinado → projeto muda para "Ativo" automaticamente
- Timestamps automaticos: `sent_at` e `signed_at`

### Congelar / Pausar contrato
- Pausar contrato com motivo opcional → projeto muda para "Pausado"
- Retomar contrato → projeto volta para "Ativo"
- Alerta quando pausa excede 5 meses (limite para reajuste)

### Rescisao com multa
- Rescindir contrato calcula multa de 10% automaticamente
- Modal com valor da multa e opcao de gerar parcela
- Projeto muda para "Arquivado" automaticamente

---

## Fases do Projeto

### CRUD de fases
- Criar, editar, remover fases do projeto com nome e ordem
- Status: Pendente, Em andamento, Concluida

### Servicos vinculados a fases
- Vincular servicos do catalogo a cada fase do projeto
- Desvincular servicos

### Aprovacao de fase
- Status de aprovacao: Pendente, Aprovada, Revisao solicitada
- Acoes: Aprovar fase, Solicitar revisao
- Badges visuais no detalhe do projeto

### Progresso automatico
- Barra de progresso no detalhe do projeto: "X de Y fases concluidas (Z%)"
- Badge "Projeto pode ser concluido" quando 100%

---

## Entregas

### Vincular entregas a fases e servicos
- Campo opcional "Fase" e "Servico" no formulario de entrega
- Rastreabilidade: cada entrega sabe a qual fase/servico pertence

---

## Dashboard Financeiro

### Cards de resumo
- "A receber" — soma das parcelas pendentes (azul)
- "Vencido" — soma das parcelas vencidas (vermelho)
- "Recebido este mes" — soma dos pagamentos do mes (verde)

---

## Migrations pendentes

As seguintes migrations precisam ser aplicadas no Supabase (`supabase db push`):

1. `20260420000200_system_contract_template.sql` — template do sistema + company_id nullable
2. `20260420000300_services_and_installments.sql` — tabelas services + contract_installments + seed
3. `20260421000100_contract_services_and_duration.sql` — contract_services + campos duracao/pausa
4. `20260421000200_stages_services_approval_dashboard.sql` — stage_services + campos aprovacao
5. `20260421000300_deliveries_progress_addenda.sql` — stage_id/service_id em entregas + contract_addenda

---

## Tabelas novas (5)

| Tabela | Funcao |
|--------|--------|
| `services` | Catalogo de servicos (sistema + empresa) |
| `contract_installments` | Parcelas / contas a receber |
| `contract_services` | Servicos vinculados ao contrato |
| `project_stage_services` | Servicos vinculados a fases |
| `contract_addenda` | Aditivos contratuais |

## Routers novos (5)

| Router | Procedures |
|--------|-----------|
| `services` | list, create, update, archive |
| `contractInstallments` | list, listByCompany, summary, create, createBatch, update, delete |
| `projectStages` | list, create, update, delete, linkService, unlinkService, listServicesByStage, approve, requestRevision |
| `contractAddenda` | list, create, update, delete |
| (modificado) `contracts` | + rescind, + on_hold/rescinded status, + serviceIds no create, + variaveis [contrato_servicos]/[contrato_duracao] |
