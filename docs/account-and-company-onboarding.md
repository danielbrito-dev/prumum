# account-and-company-onboarding.md

# Prumum — Account, Company and Access Model Specification

## Objetivo
Definir o modelo de contas, empresas, vínculos, convites e permissões do Prumum.

Este documento estabelece como usuários entram no sistema, como empresas são criadas, como vínculos funcionam e como perfis de cliente com acesso limitado devem ser tratados.

---

## Contexto
O Prumum é um software multi-tenant para escritórios de arquitetura.

Isso significa que:

- um mesmo usuário pode participar de uma ou mais empresas
- cada empresa possui seus próprios dados, equipe, clientes, projetos e informações operacionais
- o acesso aos dados depende do vínculo do usuário com a empresa e do papel que ele possui nela

Além disso, o sistema deve permitir que um membro da equipe crie um acesso limitado para um cliente, de forma que esse cliente possa entrar no sistema apenas para visualizar seu próprio perfil e informações autorizadas.

---

# 1. Princípios do modelo de acesso

## 1.1 Multi-tenant
Cada empresa deve funcionar como um workspace isolado.

Os dados de uma empresa não devem ficar visíveis para outra empresa, salvo por acesso administrativo interno da plataforma.

---

## 1.2 Um usuário pode ter múltiplos vínculos
Um mesmo usuário pode:

- ser owner de uma empresa
- ser admin de outra
- ser member em uma terceira
- ser client_viewer em um contexto específico

O sistema deve permitir múltiplos vínculos sem duplicar contas desnecessariamente.

---

## 1.3 Conta é diferente de empresa
No Prumum:

- **conta** = identidade da pessoa no sistema
- **empresa** = workspace organizacional onde os dados vivem
- **vínculo** = relação entre conta e empresa

---

## 1.4 Permissão deve ser contextual
Permissões não devem ser atribuídas apenas ao usuário de forma global.

Elas devem ser atribuídas com base em:

- empresa
- papel do usuário naquela empresa
- contexto adicional quando necessário

---

## 1.5 Cliente com acesso é um caso especial de usuário
O cliente que entra no sistema não deve ser tratado como membro operacional do escritório.

Ele deve ter um perfil de acesso restrito, orientado a visualização do próprio contexto.

---

# 2. Entidades principais

## 2.1 User
Representa a identidade global de uma pessoa no sistema.

### Responsabilidades
- autenticação
- identidade principal
- vínculo com uma ou mais empresas
- vínculo opcional com um ou mais perfis de cliente

### Campos sugeridos
- `id`
- `name`
- `email`
- `password_hash` ou identificador do provider de autenticação
- `email_verified_at`
- `status`
- `created_at`
- `updated_at`

---

## 2.2 Company
Representa uma empresa ou workspace dentro do Prumum.

### Responsabilidades
- agrupar dados operacionais
- servir como tenant principal
- conter equipe, clientes, projetos, contratos e financeiro

### Campos sugeridos
- `id`
- `name`
- `slug`
- `cnpj` opcional
- `phone` opcional
- `status`
- `plan`
- `created_at`
- `updated_at`

---

## 2.3 Membership
Representa o vínculo entre um usuário e uma empresa.

### Responsabilidades
- indicar a participação do usuário em uma empresa
- definir papel e status do vínculo
- permitir que o mesmo usuário esteja em várias empresas

### Campos sugeridos
- `id`
- `user_id`
- `company_id`
- `role`
- `status`
- `created_at`
- `updated_at`

---

## 2.4 Invite
Representa um convite para ingresso em uma empresa.

### Responsabilidades
- permitir onboarding por convite
- registrar papel pretendido
- controlar aceitação e validade

### Campos sugeridos
- `id`
- `company_id`
- `email`
- `role`
- `token`
- `expires_at`
- `accepted_at`
- `invited_by_user_id`
- `created_at`
- `updated_at`

---

## 2.5 Client
Representa o cliente de negócio dentro da empresa.

### Responsabilidades
- armazenar dados do cliente do escritório
- ser o centro do relacionamento comercial e operacional
- poder ou não ter um usuário vinculado para acesso externo

### Campos sugeridos
- `id`
- `company_id`
- `name`
- `email` opcional
- `phone` opcional
- `document` opcional
- `status`
- `created_at`
- `updated_at`

---

## 2.6 Client Access
Representa a vinculação entre um `User` e um `Client` para acesso externo restrito.

### Objetivo
Permitir que uma pessoa cliente tenha login e visualize apenas o seu próprio contexto.

### Campos sugeridos
- `id`
- `client_id`
- `user_id`
- `company_id`
- `access_role`
- `status`
- `created_at`
- `updated_at`

---

# 3. Papéis iniciais

## 3.1 Papéis de equipe da empresa

### `owner`
Responsável principal pela empresa.

#### Permissões esperadas
- editar dados da empresa
- gerenciar equipe
- convidar usuários
- remover usuários
- alterar papéis
- acessar todas as áreas da empresa
- gerenciar configurações críticas

---

### `admin`
Usuário com gestão operacional ampla.

#### Permissões esperadas
- convidar usuários
- gerenciar parte relevante da operação
- acessar áreas amplas do sistema
- criar clientes e projetos
- criar acessos de cliente conforme política interna

#### Restrições possíveis
- sem poder transferir ownership
- sem poder excluir a empresa
- sem acesso a ações extremamente sensíveis, se desejado

---

### `member`
Usuário operacional da empresa.

#### Permissões esperadas
- acessar rotinas do sistema conforme escopo funcional
- criar e editar dados operacionais permitidos
- cadastrar clientes
- atuar na operação diária

#### Restrições
- não gerencia empresa como owner
- não altera configurações críticas
- permissões mais refinadas podem existir no futuro

---

## 3.2 Papel de cliente externo

### `client_viewer`
Usuário externo vinculado a um cliente específico.

#### Objetivo
Permitir acesso limitado ao próprio perfil e às informações autorizadas do seu relacionamento com o escritório.

#### Permissões esperadas
- acessar apenas o próprio perfil de cliente
- visualizar informações autorizadas relacionadas a si
- visualizar dados de projetos ou documentos apenas se explicitamente liberados
- não acessar dados de outros clientes
- não acessar áreas internas da empresa
- não participar da equipe operacional

---

# 4. Estados sugeridos

## 4.1 Status do usuário
- `active`
- `inactive`
- `blocked`

---

## 4.2 Status da empresa
- `trial`
- `active`
- `inactive`
- `suspended`
- `cancelled`

---

## 4.3 Status do vínculo de membership
- `pending`
- `active`
- `revoked`

---

## 4.4 Status do convite
- `pending`
- `accepted`
- `expired`
- `cancelled`

---

## 4.5 Status do acesso do cliente
- `pending`
- `active`
- `revoked`

---

# 5. Fluxos principais

# 5.1 Fluxo de criação de conta e empresa

## Objetivo
Permitir que um novo usuário entre no sistema e crie sua empresa sem depender de operação manual da plataforma.

## Etapas

### Etapa 1 — criar conta
O usuário informa:
- nome
- e-mail
- senha

Ou entra com login social, se existir.

---

### Etapa 2 — verificar e-mail
Fluxo recomendado, ainda que possa ser flexibilizado na fase inicial.

---

### Etapa 3 — criar empresa
O usuário informa:
- nome da empresa
- telefone opcional
- tamanho da equipe opcional
- outras informações complementares se necessário

---

### Etapa 4 — criação automática do vínculo
Após a criação da empresa, o sistema cria:

- a empresa
- o vínculo `membership`
- `role = owner`
- `status = active`

---

### Etapa 5 — entrada no workspace
O usuário entra no dashboard da empresa recém-criada.

---

# 5.2 Fluxo de convite para membro da equipe

## Objetivo
Permitir que owner ou admin convide outras pessoas para participar da empresa.

## Etapas

### Etapa 1
Usuário com permissão acessa área de equipe.

### Etapa 2
Informa:
- nome opcional
- e-mail
- papel desejado

### Etapa 3
Sistema cria `invite`.

### Etapa 4
Convidado recebe link.

### Etapa 5
Ao aceitar:
- cria conta ou faz login
- sistema cria `membership`
- entra na empresa com o papel definido

---

# 5.3 Fluxo de usuário com múltiplos vínculos

## Objetivo
Permitir que a mesma conta participe de mais de uma empresa.

## Regras
- um mesmo e-mail não deve gerar múltiplas contas desnecessárias
- ao aceitar convite de outra empresa, o sistema apenas adiciona novo `membership`
- o usuário deve conseguir alternar entre empresas às quais possui acesso

## Experiência recomendada
- seletor de empresa no topo da aplicação
ou
- seletor logo após login, quando houver mais de uma empresa disponível

---

# 5.4 Fluxo de criação de cliente com acesso viewer

## Objetivo
Permitir que um membro da equipe cadastre um cliente e, se desejar, crie um acesso limitado para esse cliente entrar no sistema.

## Regras gerais
- o cliente de negócio pode existir sem login
- login do cliente é opcional
- o acesso externo deve ser explicitamente habilitado
- o cliente só pode visualizar seu próprio contexto

---

## Etapas sugeridas

### Etapa 1 — cadastro do cliente
Usuário da equipe cria o registro do cliente:
- nome
- e-mail
- telefone
- dados relevantes

### Etapa 2 — decisão de acesso
Durante ou após o cadastro, o sistema oferece a opção:

**“Criar acesso para este cliente”**

### Etapa 3 — criação do usuário do cliente
Se o e-mail ainda não existir:
- sistema cria `User`
ou
- sistema envia convite para criação de senha

Se o e-mail já existir:
- sistema vincula a conta existente ao cliente, desde que as regras de segurança permitam

### Etapa 4 — criação do client access
O sistema cria:
- `client_access`
- `company_id`
- `client_id`
- `user_id`
- `access_role = client_viewer`

### Etapa 5 — envio de convite
O cliente recebe e-mail para ativar ou acessar a conta.

---

# 6. Regras de segurança para cliente viewer

## Regra 1
Cliente viewer nunca deve ver lista global de clientes.

## Regra 2
Cliente viewer nunca deve ver dados internos da equipe.

## Regra 3
Cliente viewer nunca deve ver financeiro global da empresa.

## Regra 4
Cliente viewer só pode ver o contexto explicitamente vinculado ao seu `client_id`.

## Regra 5
Caso existam múltiplos projetos ligados ao mesmo cliente, a visualização deve se limitar apenas àquele cliente e seus ativos autorizados.

## Regra 6
A interface do cliente viewer deve ser separada da experiência operacional da equipe, mesmo que compartilhe a mesma base de autenticação.

---

# 7. O que o cliente viewer pode ver

## Escopo mínimo recomendado
- seu próprio perfil
- seus próprios dados cadastrais visíveis
- projetos vinculados a ele, se permitido
- documentos vinculados a ele, se permitido
- status geral do relacionamento, se permitido

---

## Escopo que deve nascer bloqueado por padrão
- observações internas
- dados financeiros internos do escritório
- comentários internos da equipe
- demais clientes
- usuários da equipe
- dashboards internos
- configurações da empresa

---

# 8. Regras de autorização

## 8.1 Nível 1 — autenticação
Verifica se o usuário está logado.

## 8.2 Nível 2 — contexto de empresa
Verifica se o usuário possui acesso à empresa atual por `membership` ou por `client_access`.

## 8.3 Nível 3 — papel
Verifica o papel do usuário naquele contexto.

## 8.4 Nível 4 — escopo do recurso
Verifica se o recurso acessado pertence ao escopo permitido.

### Exemplo
Mesmo que um usuário seja `client_viewer`, ele só pode ler:
- seu próprio `client_id`
- recursos explicitamente relacionados a esse `client_id`

---

# 9. Modelo de navegação recomendado

## 9.1 Usuário interno com membership
Após login:
- escolhe empresa, se houver mais de uma
- entra no dashboard interno da empresa

---

## 9.2 Cliente viewer
Após login:
- entra diretamente no portal do cliente
ou
- entra em uma experiência simplificada limitada ao seu contexto

---

## 9.3 Caso híbrido
Se um mesmo usuário tiver:
- `membership` em uma empresa
- `client_access` em outra empresa

O sistema deve permitir troca segura de contexto, deixando claro o modo atual:
- modo equipe
- modo cliente

---

# 10. Painel admin interno da plataforma

## Objetivo
Permitir controle operacional da plataforma sem ser parte do fluxo principal do cliente.

## Deve permitir
- listar usuários
- listar empresas
- listar memberships
- listar client access
- ativar/desativar empresa
- ativar/desativar usuário
- reenviar convites
- investigar vínculos
- suporte operacional

## Não deve substituir
- criação normal de conta
- criação normal de empresa
- convites padrão de equipe

---

# 11. Casos de uso principais

## Caso 1 — novo owner cria empresa
1. cria conta
2. cria empresa
3. vira owner
4. entra no sistema

---

## Caso 2 — usuário já existente entra em nova empresa
1. recebe convite
2. aceita convite
3. mantém mesma conta
4. ganha novo membership

---

## Caso 3 — member cadastra cliente sem login
1. cria client
2. cliente fica apenas como registro de negócio

---

## Caso 4 — member cadastra cliente com login
1. cria client
2. habilita acesso
3. sistema cria ou vincula user
4. cria client access
5. envia convite
6. cliente entra como viewer

---

## Caso 5 — owner administra equipe
1. visualiza usuários da empresa
2. convida novos membros
3. altera papéis
4. revoga acesso quando necessário

---

# 12. Regras de produto recomendadas

## Regra 1
Toda conta deve ser única por e-mail.

## Regra 2
Toda participação em empresa deve acontecer via `membership` ou `client_access`.

## Regra 3
O sistema não deve duplicar contas apenas porque a pessoa entrou em mais de uma empresa.

## Regra 4
Cliente com login não deve ser tratado automaticamente como membro da equipe.

## Regra 5
A criação de acesso para cliente deve ser uma ação explícita e auditável.

## Regra 6
Toda mudança de papel ou revogação de acesso deve ser registrada.

---

# 13. Auditoria recomendada

## Eventos importantes para registrar
- criação de conta
- criação de empresa
- aceite de convite
- criação de membership
- alteração de papel
- revogação de acesso
- criação de client access
- ativação de acesso de cliente
- desativação de acesso de cliente

---

# 14. Estrutura de dados mínima sugerida

## users
- `id`
- `name`
- `email`
- `password_hash`
- `email_verified_at`
- `status`
- `created_at`
- `updated_at`

## companies
- `id`
- `name`
- `slug`
- `status`
- `plan`
- `created_at`
- `updated_at`

## memberships
- `id`
- `user_id`
- `company_id`
- `role`
- `status`
- `created_at`
- `updated_at`

## invites
- `id`
- `company_id`
- `email`
- `role`
- `token`
- `expires_at`
- `accepted_at`
- `invited_by_user_id`
- `created_at`
- `updated_at`

## clients
- `id`
- `company_id`
- `name`
- `email`
- `phone`
- `status`
- `created_at`
- `updated_at`

## client_access
- `id`
- `company_id`
- `client_id`
- `user_id`
- `access_role`
- `status`
- `created_at`
- `updated_at`

---

# 15. Decisões recomendadas para a primeira versão

## Incluir já
- criação de conta
- criação de empresa
- membership multiempresa
- convites de equipe
- client viewer
- client access separado de membership
- painel admin interno básico

---

## Deixar para fases futuras
- permissões extremamente granulares
- papéis customizáveis por empresa
- SSO corporativo
- delegação avançada
- múltiplos perfis por cliente
- portal do cliente altamente configurável

---

# 16. Síntese da arquitetura recomendada

## Modelo recomendado
O Prumum deve operar com:

- autenticação global por usuário
- empresas como tenants isolados
- vínculos via membership para equipe
- vínculos via client_access para clientes externos
- suporte a múltiplas empresas por usuário
- criação self-serve de conta e empresa
- painel admin interno apenas para suporte e operação

---

# 17. Resumo executivo

## Conta
Identidade global da pessoa no sistema.

## Empresa
Workspace isolado onde vivem os dados do escritório.

## Membership
Vínculo de equipe entre usuário e empresa.

## Client
Registro de cliente de negócio do escritório.

## Client Access
Vínculo que permite ao cliente entrar no sistema com acesso restrito.

## Resultado
Essa arquitetura permite escalar o produto como SaaS, suportar múltiplos vínculos por usuário e oferecer um portal controlado para clientes externos sem misturá-los à operação interna do escritório.

---

# Conclusão
O modelo de acesso do Prumum deve separar claramente:

- identidade do usuário
- contexto da empresa
- papel operacional
- acesso externo de cliente

Essa separação cria uma base sólida para crescimento do produto, onboarding self-serve, múltiplas empresas por usuário e futuras evoluções de permissão.