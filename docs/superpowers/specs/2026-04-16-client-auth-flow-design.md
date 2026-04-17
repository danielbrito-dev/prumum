# Design — Fluxo de Autenticação do Cliente

**Data:** 2026-04-16
**Status:** Aprovado

---

## 1. Login do cliente (`/cliente/entrar`)

### Layout
Split-screen (mesmo estilo de `/entrar` e `/aceitar/[token]`):
- **Esquerda:** editorial voltado pro cliente — "Acompanhe seu projeto" com tom acolhedor
- **Direita:** form simples — email + senha + botão "Entrar"

### Comportamento
- Após login bem-sucedido: redirect pra `/cliente`
- Link "Esqueci minha senha" → `/recuperar-senha`
- **Sem link pra criar conta** — conta de cliente é criada exclusivamente via convite do escritório
- Se login falha: erro traduzido em PT-BR (mesmos patterns de `/entrar`)

---

## 2. Guard no proxy.ts

Atualizar o proxy para proteger ambas as áreas:

```
/painel/*           → sem sessão → /entrar
/cliente/entrar     → rota pública (sem guard)
/cliente/*          → sem sessão → /cliente/entrar
/onboarding/*       → sem sessão → /entrar
```

O proxy NÃO verifica membership ou client_access (evitar queries em toda request). Ele só verifica se tem sessão Supabase ativa.

---

## 3. Guard no layout do painel (`/painel/layout.tsx`)

Verificação server-side após o proxy:
- **Tem membership ativo** → entra no painel normalmente
- **Não tem membership, tem client_access** → redirect pra `/cliente` (é um cliente tentando acessar área do escritório)
- **Não tem nenhum vínculo** → redirect pra `/onboarding/empresa` (user novo que precisa criar empresa)

Isso substitui o guard atual que só verifica membership e redireciona cegamente pro onboarding.

---

## 4. Guard no layout do cliente (`/cliente/layout.tsx`)

Verificação server-side:
- **Tem client_access ativo** → renderiza o layout do portal
- **Não tem client_access** → redirect pra `/` (home do site)

Um membro do escritório que tenta acessar `/cliente` sem client_access é redirecionado pra home. Não vê o portal.

---

## 5. Separação de áreas (regra de segurança)

- `/painel/*` — **exclusivo** pra quem tem `membership` ativo na company
- `/cliente/*` — **exclusivo** pra quem tem `client_access` ativo
- Cliente com sessão ativa **nunca** acessa `/painel`
- Membro sem client_access **nunca** acessa `/cliente`
- O proxy bloqueia acesso sem sessão; os layouts verificam o tipo de vínculo

---

## 6. Botão "Área do cliente" no site

Já adicionado no `site-header.tsx`. Aponta pra `/cliente` → proxy redireciona pra `/cliente/entrar` se não logado → após login vai pro portal.
