# ui-design-principles.md

# Prumum — UI Design Principles

## Objetivo
Definir os princípios de design de interface do Prumum para garantir consistência na criação de telas, fluxos e componentes.

Este documento orienta como a UI deve se comportar visual e funcionalmente, traduzindo a identidade da marca em experiência de produto.

---

## Princípio central
A interface do Prumum deve fazer o usuário sentir que o escritório está mais organizado, mais claro e mais controlado.

A UI não deve apenas parecer bonita. Ela deve transmitir:

- ordem
- previsibilidade
- precisão
- confiança
- calma operacional

---

# 1. Clareza acima de efeito

## Regra
Toda tela deve ser fácil de ler, escanear e entender rapidamente.

A clareza sempre tem prioridade sobre efeitos visuais, ornamentação ou experimentalismo.

## Implicações
- evitar elementos decorativos sem função
- evitar excesso de informação simultânea
- destacar apenas o que realmente importa
- usar hierarquia visual forte
- reduzir ruído em decisões frequentes

## Pergunta de validação
O usuário entende em poucos segundos:
- onde está
- o que está vendo
- o que precisa fazer agora

---

# 2. Estrutura antes de estética

## Regra
A sensação de sofisticação do Prumum deve vir da organização da interface, não do excesso de styling.

## Implicações
- grids consistentes
- alinhamentos rigorosos
- espaçamentos previsíveis
- padrões estáveis de composição
- repetição intencional de estruturas

## Pergunta de validação
A tela parece construída com método?

---

# 3. Um objetivo principal por tela

## Regra
Cada tela deve ter uma finalidade predominante.

A interface não deve tentar resolver múltiplas intenções concorrentes no mesmo nível de destaque.

## Implicações
- CTA principal claro
- blocos secundários com menor peso visual
- hierarquia entre leitura, ação e contexto
- evitar dashboards que parecem “mural de tudo”

## Exemplos
- página de projeto: foco em status, etapas e próximos passos
- página financeira: foco em recebimentos, pendências e visão consolidada
- tela de proposta: foco em criação, revisão ou envio

---

# 4. Informação acionável acima de informação decorativa

## Regra
Toda informação exibida deve apoiar decisão, acompanhamento ou execução.

## Implicações
- gráficos precisam responder perguntas reais
- indicadores devem ter utilidade prática
- tabelas devem ajudar o usuário a agir
- cards devem trazer síntese, não enfeite

## Evitar
- métricas sem contexto
- dashboards excessivamente promocionais
- visual bonito sem utilidade operacional

---

# 5. Calma visual

## Regra
O Prumum deve parecer um software calmo.

A interface deve reduzir sensação de caos, urgência artificial e poluição cognitiva.

## Implicações
- uso controlado de cor
- poucos pontos de alto contraste por tela
- respiro entre blocos
- transições discretas
- estados visuais previsíveis

## Evitar
- telas carregadas
- múltiplos destaques competindo
- excesso de badges, banners e alertas
- animações chamativas

---

# 6. Consistência cria confiança

## Regra
A repetição consistente de padrões deve ser tratada como parte da qualidade do produto.

## Implicações
- componentes com comportamento previsível
- padrões de formulário repetíveis
- estrutura semelhante entre listagens
- mesma lógica para estados, feedbacks e ações

## Exemplos
- ações primárias sempre no mesmo padrão visual
- filtros no mesmo lugar entre telas equivalentes
- tabelas com comportamento consistente
- modais com mesma hierarquia estrutural

---

# 7. Especialização sem complicação

## Regra
A interface deve parecer feita para arquitetura, mas nunca deve exigir esforço extra para ser entendida.

## Implicações
- linguagem aderente ao universo do escritório
- organização compatível com a rotina do arquiteto
- terminologia familiar
- fluxos simples mesmo em contextos técnicos

## Evitar
- jargão excessivo
- nomenclaturas confusas
- estruturas que parecem ERP pesado
- excesso de parametrização logo no início

---

# 8. Densidade controlada

## Regra
Como o produto terá muitos dados, a densidade de informação deve ser controlada com rigor.

## Implicações
- usar agrupamento visual
- quebrar informação complexa em seções
- priorizar leitura vertical
- oferecer detalhes progressivamente

## Estratégias
- resumo no topo
- detalhe abaixo
- colapsar complexidade quando possível
- usar tabs apenas quando realmente ajudarem

---

# 9. Progressão de complexidade

## Regra
A interface deve revelar complexidade aos poucos.

## Implicações
- mostrar o essencial primeiro
- esconder configurações avançadas quando apropriado
- usar disclosure progressivo
- evitar expor todos os campos e decisões de uma só vez

## Exemplo
Ao criar um projeto:
- primeiro informações básicas
- depois etapas e responsáveis
- depois configurações complementares

---

# 10. Feedback sempre claro

## Regra
Toda ação importante deve ter retorno visível e compreensível.

## Implicações
- salvar deve confirmar sucesso
- erro deve dizer o que aconteceu
- carregamento deve ser perceptível
- estados vazios devem orientar próximos passos

## Evitar
- silêncio após ação
- erro genérico
- loading sem contexto
- ações destrutivas sem confirmação

---

# 11. Design para decisão, não só para cadastro

## Regra
O Prumum não deve parecer apenas um sistema de preenchimento de dados.

A interface deve ajudar o usuário a decidir, acompanhar e priorizar.

## Implicações
- destacar pendências
- mostrar status com clareza
- evidenciar próximos passos
- transformar dados em leitura gerencial

## Exemplo
Em vez de só listar projetos:
- mostrar atrasados
- mostrar próximos vencimentos
- mostrar bloqueios
- mostrar andamento geral

---

# 12. Prioridade para uso recorrente

## Regra
As tarefas mais frequentes devem ser mais rápidas, mais visíveis e mais fáceis.

## Implicações
- reduzir cliques em rotinas repetidas
- priorizar ações comuns
- manter atalhos e padrões consistentes
- evitar esconder o fluxo principal atrás de menus complexos

## Pergunta de validação
O usuário frequente fica mais rápido com o sistema conforme o uso aumenta?

---

# 13. O sistema deve parecer profissional, não pesado

## Regra
Como é um software B2B, a interface precisa transmitir seriedade sem parecer burocrática.

## Implicações
- linguagem visual limpa
- tipografia bem resolvida
- ações claras
- uso maduro de componentes
- aparência moderna sem exagero

## Evitar
- cara de sistema legado
- visual duro demais
- excesso de cinza sem contraste
- formalismo frio e cansativo

---

# 14. Ação principal sempre evidente

## Regra
O usuário nunca deve ter dúvida sobre qual é a ação principal do contexto atual.

## Implicações
- um CTA dominante por bloco ou tela
- ações secundárias com menos peso visual
- ações destrutivas isoladas e protegidas
- posição consistente para ações principais

---

# 15. Estados vazios também são UX

## Regra
Toda ausência de dado deve orientar o usuário e manter a sensação de produto bem cuidado.

## Implicações
Estados vazios devem:
- explicar o que falta
- mostrar o benefício de preencher
- indicar a próxima ação

## Evitar
- páginas vazias sem contexto
- mensagem genérica de “sem dados”
- interface quebrada quando não há conteúdo

---

# 16. Tabelas devem ser elegantes e operáveis

## Regra
Tabelas são essenciais no produto e devem equilibrar densidade com legibilidade.

## Implicações
- boa altura de linha
- contraste moderado
- alinhamento consistente
- colunas com prioridade clara
- filtros objetivos
- ações por linha discretas

## Evitar
- aparência apertada
- excesso de bordas
- ações demais por linha
- colunas pouco úteis

---

# 17. Formulários devem reduzir fricção

## Regra
Formulários devem parecer simples mesmo quando o processo for mais complexo.

## Implicações
- agrupar campos por lógica
- usar labels claros
- evitar sobrecarga inicial
- mostrar obrigatoriedade com clareza
- manter bom espaçamento e ordem natural de preenchimento

## Evitar
- formularios longos sem seções
- labels ambíguos
- excesso de campos opcionais no topo
- múltiplos estilos de input na mesma tela

---

# 18. Dashboards devem responder perguntas reais

## Regra
Dashboards do Prumum devem servir à gestão do escritório e não apenas à estética do produto.

## Perguntas que dashboards devem responder
- o que precisa da minha atenção agora
- quais projetos estão atrasados
- o que vai vencer em breve
- como está meu fluxo de recebimentos
- onde há gargalo operacional

## Evitar
- dashboards genéricos
- excesso de cards numéricos sem contexto
- gráficos complexos demais
- métricas sem consequência prática

---

# 19. Hierarquia visual padrão

## Regra
Toda tela deve obedecer uma hierarquia visual previsível.

## Ordem recomendada
1. contexto da página
2. resumo principal
3. ação principal
4. conteúdo operacional
5. detalhes secundários
6. histórico ou informação complementar

---

# 20. Sofisticação silenciosa

## Regra
A elegância do Prumum deve ser percebida na disciplina do design, não no exagero visual.

## Isso significa
- boas proporções
- tipografia bem aplicada
- cores contidas
- componentes refinados
- detalhes discretos
- alta consistência

## Não significa
- efeitos luxuosos
- excesso de gradientes
- interfaces chamativas demais
- visual “premium” artificial

---

# Regras práticas por tipo de tela

## Listagens
Devem priorizar:
- busca
- filtro
- visão rápida
- ações recorrentes
- status claros

## Detalhe de entidade
Devem priorizar:
- resumo do item
- status
- próximos passos
- histórico relevante
- blocos bem separados

## Formulários
Devem priorizar:
- preenchimento linear
- agrupamento lógico
- erros claros
- ação de salvar evidente

## Dashboards
Devem priorizar:
- leitura executiva
- sinais de atenção
- visão resumida
- acesso rápido a análise e ação

## Configurações
Devem priorizar:
- clareza
- segurança
- previsibilidade
- baixo risco de erro

---

# Anti-patterns

## O que evitar no Prumum
- telas lotadas
- múltiplos CTAs primários
- excesso de cards e widgets
- cor forte demais competindo com o conteúdo
- tabelas com pouca legibilidade
- formulários sem agrupamento
- status pouco claros
- excesso de modais para fluxos simples
- navegação confusa
- componentes visualmente inconsistentes

---

# Checklist de revisão de tela

## Antes de aprovar uma tela, verificar
- o objetivo principal está claro?
- a hierarquia visual está evidente?
- existe apenas um foco principal de ação?
- a tela parece calma e organizada?
- os componentes seguem padrão?
- a informação exibida ajuda a decidir ou agir?
- existe excesso de ruído?
- o layout parece previsível e profissional?
- o usuário entende o próximo passo?

---

# Síntese final
A UI do Prumum deve transformar complexidade operacional em clareza.

Ela deve parecer precisa, estável e madura.
Cada tela deve reforçar a percepção de que o escritório está mais organizado porque está usando um sistema pensado para isso.