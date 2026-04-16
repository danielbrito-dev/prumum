# feature-client-communication-portal.md

# Prumum — Feature Spec: Portal de Comunicação e Entregas do Cliente

## Objetivo
Criar uma área centralizada de comunicação entre escritório e cliente, permitindo organizar entregas, materiais do projeto, registros textuais e orientações de acompanhamento em um único portal de fácil acesso.

A feature deve resolver dois problemas ao mesmo tempo:

- organizar os materiais e entregas do projeto para o cliente
- orientar o cliente sobre o processo da obra e sobre como interagir com o escritório

---

## Contexto
Hoje, o escritório compartilha com o cliente uma pasta de entregas contendo materiais e documentos do projeto.

Essa pasta reúne conteúdos como:

- detalhamento
- marcenaria
- marmoraria
- finalização da obra em desenho
- diário de projeto
- imagens e 3D
- listas de compras
- PDFs e planilhas
- manual de obra
- manual do cliente

Embora essa estrutura ajude, o processo ainda é difícil de manter e pouco intuitivo para o cliente.

---

## Problema
A comunicação com o cliente hoje depende de uma estrutura de pastas compartilhadas e de explicações paralelas sobre como acessar e entender o conteúdo.

Isso gera dois tipos principais de dificuldade.

### Problema 1 — dificuldade operacional para o escritório
A alimentação e manutenção desse material é manual, exigindo organização constante da equipe.

### Problema 2 — dificuldade de navegação e compreensão para o cliente
O cliente precisa:
- acessar o link correto
- entender onde cada coisa está
- saber que tipo de material existe
- localizar rapidamente o que procura
- compreender o processo da própria obra
- entender como deve interagir com o escritório ao longo do projeto

---

## Hipótese da solução
Se o Prumum oferecer um portal estruturado para o cliente, com categorias claras de conteúdo e materiais orientativos sobre projeto e obra, o escritório reduzirá o esforço manual de comunicação e o cliente terá uma experiência mais clara, organizada e autônoma.

---

## Proposta da feature
Cada projeto poderá ter um portal do cliente com dois grandes blocos:

### 1. Entregas do projeto
Área onde o cliente acessa materiais produzidos e documentos relacionados ao projeto.

### 2. Orientações e acompanhamento
Área onde o cliente entende como funciona o processo, onde encontrar cada tipo de informação e como acompanhar sua obra.

---

# 1. Estrutura conceitual da feature

## Nome funcional sugerido
**Portal do Cliente**

## Nome alternativo interno
**Communication & Deliveries Hub**

---

## O portal deve organizar conteúdos em seções claras
### Seções iniciais sugeridas
- Entregas do projeto
- Diário de projeto
- Imagens e 3D
- Lista de compras
- Manual do cliente
- Manual de obra

---

# 2. O que o cliente deve conseguir fazer

## O cliente deve conseguir:
- entrar em um ambiente simples e centralizado
- visualizar as entregas do seu projeto
- encontrar rapidamente materiais por tipo
- abrir imagens, PDFs, planilhas e links
- consultar um diário com decisões e registros do projeto
- entender o processo da obra
- entender como acessar e usar o material disponibilizado
- compreender o fluxo de relacionamento com o escritório

---

# 3. O que o escritório deve conseguir fazer

## O escritório deve conseguir:
- cadastrar e organizar entregas por projeto
- publicar materiais para visualização do cliente
- registrar entradas de diário de projeto
- publicar imagens e materiais de 3D
- disponibilizar listas de compras
- disponibilizar um manual do cliente
- disponibilizar um manual de obra
- decidir o que é interno e o que é visível ao cliente

---

# 4. Conteúdos identificados na fala do cliente piloto

## 4.1 Entregas técnicas
Conteúdos relacionados ao desenvolvimento técnico do projeto.

### Categorias citadas
- detalhamento
- marcenaria
- marmoraria
- finalização da obra em desenho

---

## 4.2 Diário de projeto
Arquivo textual que funciona como consolidação de tudo o que foi definido no projeto.

### Função
Reunir:
- atas ou registros de reunião
- definições tomadas
- observações importantes
- histórico de alinhamentos do projeto

---

## 4.3 Imagens e 3D
Materiais visuais produzidos ao longo do projeto.

### Função
Permitir que o cliente:
- visualize o material
- compartilhe com terceiros
- consulte imagens produzidas de forma organizada

---

## 4.4 Lista de compras
Conteúdo que pode estar em PDF ou planilha.

### Itens citados
- metais
- louças
- móveis soltos
- iluminação

---

## 4.5 Manual do cliente
Conteúdo explicativo sobre como o cliente deve interagir com o escritório e com o portal.

### Problema que resolve
O cliente precisa entender:
- como acessar o link
- onde está cada coisa
- como navegar pelo material
- qual é o passo a passo de interação com o escritório

---

## 4.6 Manual de obra
Conteúdo explicativo para o cliente entender o processo da obra dele.

### Problema que resolve
O cliente tem dificuldade para compreender o andamento e o processo da obra.

---

# 5. Leitura de produto

## A feature não deve ser tratada apenas como repositório de arquivos
Ela deve ser tratada como uma combinação de:

- organização documental
- comunicação estruturada
- educação do cliente
- experiência de acompanhamento do projeto

---

# 6. Escopo funcional inicial

## Bloco A — Entregas do projeto

### RF-01
Cada projeto deve possuir uma área de entregas.

### RF-02
Usuários internos devem poder cadastrar itens de entrega por projeto.

### RF-03
Cada item deve possuir categoria.

### RF-04
Cada item deve aceitar tipos diferentes de conteúdo:
- arquivo
- imagem
- PDF
- planilha
- link
- texto

### RF-05
Cada item deve possuir controle de visibilidade:
- interno
- visível para cliente

---

## Bloco B — Diário de projeto

### RF-06
O sistema deve permitir criar registros textuais cronológicos do projeto.

### RF-07
Cada registro de diário deve poder conter:
- título
- data
- texto
- autor
- visibilidade

### RF-08
O cliente deve conseguir visualizar registros liberados do diário de projeto.

---

## Bloco C — Imagens e 3D

### RF-09
O sistema deve permitir publicar imagens e materiais visuais vinculados ao projeto.

### RF-10
O cliente deve conseguir visualizar esses materiais em uma área específica.

---

## Bloco D — Lista de compras

### RF-11
O sistema deve permitir publicar listas de compras em formato:
- PDF
- planilha
- link externo
- arquivo

### RF-12
O cliente deve conseguir localizar rapidamente a lista de compras em uma seção dedicada.

---

## Bloco E — Manual do cliente

### RF-13
O sistema deve possuir uma área textual ou estruturada para orientar o cliente sobre como usar o portal e como se relacionar com o escritório.

### RF-14
Essa área deve permitir ao escritório publicar orientações como:
- como acessar materiais
- onde cada tipo de documento fica
- como enviar dúvidas
- como acompanhar atualizações

---

## Bloco F — Manual de obra

### RF-15
O sistema deve permitir publicar um conteúdo orientativo sobre o processo da obra.

### RF-16
Esse conteúdo deve ser visível ao cliente em uma seção separada e fácil de encontrar.

---

# 7. Estrutura de navegação recomendada para o cliente

## Menu sugerido no portal do cliente
- Visão geral
- Entregas
- Diário de projeto
- Imagens e 3D
- Lista de compras
- Manual do cliente
- Manual de obra

---

## Visão geral
A visão geral deve resumir:
- nome do projeto
- status geral
- últimas atualizações
- atalhos para principais seções

---

# 8. Fluxo principal do escritório

## Cenário
Um membro da equipe quer disponibilizar materiais e orientações para o cliente.

## Fluxo
1. acessa o projeto
2. entra na área de portal do cliente
3. publica um item de entrega, entrada de diário, imagem, lista ou orientação
4. define visibilidade
5. cliente acessa seu portal
6. visualiza tudo de forma estruturada

---

# 9. Fluxo principal do cliente

## Cenário
O cliente quer encontrar uma informação do projeto ou entender o andamento da obra.

## Fluxo
1. faz login no portal
2. entra no projeto correspondente
3. navega pelas seções principais
4. encontra a informação desejada sem depender de links paralelos ou explicações extras

---

# 10. Requisitos de UX

## Para o escritório
- publicação simples
- categorização rápida
- visibilidade clara
- baixa fricção para alimentar o portal

## Para o cliente
- navegação simples
- estrutura clara
- linguagem acessível
- baixa dependência de orientação externa
- fácil localização do conteúdo

---

# 11. Requisitos não funcionais

## RNF-01 — Clareza
O cliente deve entender facilmente a diferença entre:
- materiais do projeto
- histórico do projeto
- materiais visuais
- listas de compra
- orientações de uso
- orientações da obra

---

## RNF-02 — Isolamento de acesso
O cliente deve acessar apenas:
- seus próprios dados
- seus próprios projetos
- conteúdos explicitamente liberados

---

## RNF-03 — Simplicidade
O portal do cliente não deve parecer um painel interno complexo.

---

## RNF-04 — Estrutura guiada
A informação deve ser organizada por seções claras, não por uma estrutura genérica de arquivos apenas.

---

# 12. Entidades sugeridas

## project_client_portal_sections
- id
- company_id
- project_id
- type
- title
- description
- sort_order
- is_enabled
- created_at
- updated_at

---

## project_delivery_items
- id
- company_id
- project_id
- section_type
- category
- title
- description
- content_type
- visibility
- created_by_user_id
- published_at
- created_at
- updated_at

---

## project_delivery_assets
- id
- delivery_item_id
- asset_type
- storage_path
- external_url
- text_content
- created_at
- updated_at

---

## project_journal_entries
- id
- company_id
- project_id
- title
- content
- visibility
- created_by_user_id
- entry_date
- created_at
- updated_at

---

## project_client_guides
- id
- company_id
- project_id
- guide_type
- title
- content
- visibility
- created_by_user_id
- created_at
- updated_at

---

# 13. guide_type sugeridos
- client_manual
- construction_manual

---

# 14. content_type sugeridos
- file
- image
- pdf
- spreadsheet
- link
- rich_text

---

# 15. Escopo MVP recomendado

## Incluir no MVP
- portal do cliente por projeto
- seção de entregas
- seção de diário de projeto
- seção de imagens e 3D
- seção de lista de compras
- seção de manual do cliente
- seção de manual de obra
- upload/link/texto
- controle de visibilidade
- portal viewer simples para o cliente

---

## Não incluir ainda
- comentários do cliente
- workflow de aprovação
- notificações automáticas sofisticadas
- versionamento avançado
- colaboração em tempo real
- chat embutido
- árvore de pastas complexa estilo Drive

---

# 16. Critérios de aceite

## CA-01
Dado um projeto existente, a equipe consegue acessar a área de portal do cliente.

## CA-02
A equipe consegue publicar uma entrega com categoria e visibilidade definida.

## CA-03
A equipe consegue registrar uma entrada no diário de projeto.

## CA-04
A equipe consegue publicar imagens e materiais de 3D.

## CA-05
A equipe consegue publicar listas de compras.

## CA-06
A equipe consegue publicar um manual do cliente.

## CA-07
A equipe consegue publicar um manual de obra.

## CA-08
O cliente consegue visualizar apenas os conteúdos liberados do seu próprio projeto.

## CA-09
O cliente consegue entender a organização do portal sem depender de explicação externa adicional.

---

# 17. Insight estratégico derivado da fala do piloto
O valor dessa feature não está só em centralizar arquivos.

O valor real está em:

- diminuir atrito na comunicação
- organizar a entrega do projeto
- dar autonomia ao cliente
- reduzir dúvidas repetitivas
- transformar o acompanhamento do projeto em uma experiência mais clara

---

# 18. Resumo executivo
A primeira feature do Prumum deve ser um portal do cliente por projeto, reunindo entregas, registros do projeto, imagens, listas de compras e conteúdos orientativos.

Ela resolve tanto a organização documental quanto a dificuldade do cliente em entender o processo, localizar materiais e acompanhar sua obra de forma mais autônoma e estruturada.