# Email templates — Supabase Auth

Templates HTML customizados pros e-mails que o Supabase Auth dispara, alinhados à
estética editorial sóbria do site (Graphite Blue · Stone Gray · Muted Terracotta,
Manrope/Inter com fallbacks system).

## Como aplicar no Supabase

Os templates ficam **versionados aqui no repo** e precisam ser colados manualmente
no Supabase Dashboard (não há sync automático via CLI ainda).

1. Acesse o dashboard: <https://supabase.com/dashboard/project/xipalybqshcnardztscs/auth/templates>
2. Selecione o template correspondente ao arquivo (ex: `Confirm signup` ↔ `confirm-signup.html`)
3. Cole o **conteúdo completo** do arquivo `.html` na caixa de Body.
4. Ajuste o **Subject** conforme tabela abaixo.
5. Clique em **Save changes**.

> **Importante:** depois de qualquer mudança neste diretório, lembre de
> reaplicar manualmente no dashboard. Considerar automação via Supabase
> Management API quando o ciclo de mudanças aumentar.

## Subjects sugeridos (PT-BR)

| Template Supabase | Arquivo | Subject |
|---|---|---|
| Confirm signup | `confirm-signup.html` | `Confirme seu e-mail para entrar no Prumum` |
| Invite user | `invite-user.html` | `{{ if eq .Data.kind "client" }}{{ .Data.company_name }} compartilhou o acompanhamento do seu projeto{{ else }}Você foi convidado para o {{ .Data.company_name }}{{ end }}` |
| Magic Link | _todo_ | Seu link de acesso ao Prumum |
| Change Email Address | _todo_ | Confirme a mudança do seu e-mail |
| Reset Password | `reset-password.html` | `Recupere o acesso à sua conta Prumum` |
| Reauthentication | _todo_ | Confirme que é você |

> O subject do **Invite user** usa conditional Go template — Supabase suporta no campo Subject também.

## Variáveis disponíveis (Go template syntax)

Os templates do Supabase usam [Go html/template](https://pkg.go.dev/html/template).
As variáveis variam por tipo:

| Variável | Disponível em | Descrição |
|---|---|---|
| `{{ .ConfirmationURL }}` | confirm signup, magic link, invite, change email | Link com token incorporado pra completar o fluxo |
| `{{ .Token }}` | todos | Código OTP de 6 dígitos (alternativa ao link) |
| `{{ .TokenHash }}` | todos | Hash do token (raramente usado em template) |
| `{{ .SiteURL }}` | todos | URL configurada no projeto |
| `{{ .Email }}` | todos | E-mail do destinatário |
| `{{ .Data }}` | todos | Metadados customizados passados em `signUp({ data: { ... } })` ou `inviteUserByEmail({ data: { ... } })` |
| `{{ .RedirectTo }}` | todos | Destino do redirect após confirmação |

## Padrões visuais usados

- **Largura máxima:** 560px
- **Background:** `#F7F6F2` (canvas)
- **Card:** `#FFFFFF` com border `#E5E7EB` e radius 12px
- **Eyebrow técnico:** régua terracotta (1px × 32px) + texto mono uppercase tracking 0.16em em `#C46A4A`
- **Headline:** Manrope 600, 30px, line-height 1.18, tracking -0.018em (com fallback Helvetica Neue)
- **Body:** Inter 400, 15.5px, line-height 1.65, cor `#475467`
- **CTA:** botão sólido `#2F3A4A`, texto branco, padding 14px×24px, radius 10px
- **Logo:** SVG hospedado em `https://www.prumum.com/icon.svg` (precisa existir; ver TODO abaixo)
- **Footer:** mono uppercase + linha de contato em cinza claro

## Compatibilidade

- **Outlook (Windows):** comentários condicionais MSO presentes pro botão renderizar bem.
- **Apple Mail / iOS Mail / Gmail web:** Manrope/Inter via Google Fonts carregam.
- **Gmail mobile / Outlook web:** fallback pra `Helvetica Neue` / `Arial`.
- **Modo escuro:** `color-scheme: light only` força light pra preservar o branding (Gmail/Apple Mail respeitam).
- **Mobile:** media query reduz padding e font-size do heading.

## Disparar o invite via backend

Como Supabase só tem **um** template "Invite user" pra todos os fluxos, usamos
`{{ .Data.kind }}` pra distinguir cliente vs equipe. O backend precisa passar o
payload correto via `auth.admin.inviteUserByEmail`:

### Convite de **cliente**

```ts
import { createServiceSupabase } from '@/supabase';

const service = createServiceSupabase();

await service.auth.admin.inviteUserByEmail(invitee.email, {
  // Após confirmar, manda direto pra rota que aceita o convite custom da nossa
  // tabela `invites` (que carrega o vínculo client_access).
  redirectTo: `${process.env.WEB_URL}/aceitar/${rawToken}`,
  data: {
    kind:         'client',
    company_name: company.name,
    client_name:  client.name,
    invited_by:   inviter.name,
  },
});
```

### Convite de **equipe**

```ts
await service.auth.admin.inviteUserByEmail(invitee.email, {
  redirectTo: `${process.env.WEB_URL}/aceitar/${rawToken}`,
  data: {
    kind:         'team',
    company_name: company.name,
    role:         'admin',          // ou 'member'
    invited_by:   inviter.name,
  },
});
```

> O `rawToken` aqui é o token bruto da nossa tabela `invites` (cujo SHA-256 fica
> persistido). Ele é entregue ao cliente uma única vez via essa URL.

### Variáveis usadas no template

| Variável | Quando | Conteúdo |
|---|---|---|
| `.Data.kind` | sempre | `'client'` ou `'team'` |
| `.Data.company_name` | sempre | Nome da company que está convidando |
| `.Data.invited_by` | sempre | Nome de quem disparou o convite |
| `.Data.client_name` | só `kind=client` | Nome do cliente cujo perfil será compartilhado |
| `.Data.role` | só `kind=team` | `owner` / `admin` / `member` |
| `.ConfirmationURL` | sempre | Magic link do Supabase (com nosso `redirectTo` embedded) |

## TODOs

- [x] Hospedar `icon.svg` em `apps/web/public/icon.svg`.
- [x] `confirm-signup.html`
- [x] `invite-user.html` (cliente + equipe via conditional)
- [x] `reset-password.html`
- [ ] `magic-link.html`
- [ ] `change-email.html`
- [ ] `reauthentication.html`
- [ ] Avaliar automação via Supabase Management API + GitHub Action.
- [ ] **Configurar SMTP custom no Supabase (Resend)** — sem isso o limite é ~2 e-mails/hora e o remetente é `noreply@mail.app.supabase.io`.
