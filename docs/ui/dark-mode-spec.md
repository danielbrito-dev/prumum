# dark-mode-spec.md

# Prumum — Dark Mode Specification

## Objetivo
Definir a estratégia de dark mode do Prumum e estabelecer os tokens de cor necessários para uma interface escura consistente, legível e alinhada à identidade visual da marca.

O dark mode do Prumum não deve ser tratado como inversão automática de cores.
Ele deve ser tratado como uma camada de design intencional, com contraste controlado, leitura confortável e preservação da sofisticação visual da marca.

---

## Princípio central
O dark mode do Prumum deve transmitir:

- precisão
- sobriedade
- clareza
- calma visual
- sofisticação silenciosa

A interface escura deve parecer premium e profissional, nunca agressiva, neon ou excessivamente contrastada.

---

## Objetivos do dark mode

### Objetivos funcionais
- permitir uso confortável em ambientes escuros
- reduzir fadiga visual em sessões prolongadas
- manter legibilidade e escaneabilidade
- preservar hierarquia visual da interface

### Objetivos de marca
- manter o aspecto arquitetônico e editorial do produto
- preservar a sensação de ordem e refinamento
- evitar visual “developer tool” genérico
- manter coerência com a paleta institucional do Prumum

---

# 1. Estratégia visual do dark mode

## O dark mode do Prumum deve ser
- profundo, mas não preto absoluto
- elegante, mas não dramático
- contrastado, mas não duro
- neutro, com acento controlado
- legível em dashboards, tabelas e formulários

## O dark mode do Prumum não deve ser
- preto puro dominante
- azul saturado demais
- cinza lavado sem contraste
- interface neon
- excesso de brilho em estados ativos
- aparência de painel técnico frio demais

---

## Conceito estético
A versão dark do Prumum deve parecer uma mesa de trabalho arquitetônica à noite:
- precisa
- estável
- silenciosa
- refinada
- funcional

---

# 2. Princípios de aplicação

## 2.1 Fundo em camadas
No dark mode, a interface deve ser construída com camadas de profundidade claras.

Exemplo:
- canvas
- surface base
- surface elevated
- overlays

Essas camadas devem ser distinguíveis com variações sutis de luminosidade, não com contraste exagerado.

---

## 2.2 Contraste controlado
O contraste deve ser suficiente para leitura, mas evitar extremos cansativos.

### Regra
- fundo nunca deve ser preto absoluto como padrão principal
- texto principal nunca deve ser branco puro em excesso
- bordas devem ser sutis, mas presentes
- elementos interativos devem se destacar sem parecer luminosos demais

---

## 2.3 Cores de marca adaptadas
A cor primária da marca deve continuar reconhecível no dark mode, mas sua aplicação precisa ser ajustada para contraste e conforto visual.

---

## 2.4 Estados semânticos moderados
Success, warning, error e info precisam ser visíveis no dark mode, mas com uso mais equilibrado e menos saturação aparente.

---

# 3. Estratégia de ativação

## Modos suportados
O sistema deve suportar:

- `light`
- `dark`
- `system`

---

## Comportamento recomendado
### `system`
Segue preferência do sistema operacional do usuário.

### `light`
Força interface clara.

### `dark`
Força interface escura.

---

## Persistência
A preferência do usuário deve ser persistida por conta ou local storage, conforme maturidade da aplicação.

### Recomendação futura
Persistir por usuário quando autenticado.

---

# 4. Regras gerais de adaptação visual

## 4.1 Background
O fundo geral deve migrar de tom claro editorial para um tom escuro grafite profundo.

## 4.2 Surface
Cards, modais e áreas elevadas devem se diferenciar do fundo por pequenas elevações tonais.

## 4.3 Texto
Texto principal deve usar um off-white suave, não branco puro.

## 4.4 Border
Bordas devem existir para estruturar layout, principalmente em tabelas, cards e inputs.

## 4.5 Inputs
Inputs precisam ser claramente legíveis e distinguíveis do fundo.

## 4.6 Tabelas
Tabelas precisam de separação clara entre linhas, headers e estados hover.

## 4.7 Gráficos
Gráficos devem seguir paleta controlada com contraste suficiente sem brilho excessivo.

---

# 5. Dark Mode Color Tokens

# 5.1 Brand Tokens

## `color.dark.brand.primary`
- Hex: `#8C9AAF`
- Nome: Soft Steel Blue

Uso:
- botões primários
- links principais
- foco
- seleção
- navegação ativa

Observação:
Versão adaptada da identidade do Graphite Blue para fundo escuro.

---

## `color.dark.brand.secondary`
- Hex: `#A1A8B3`
- Nome: Cool Stone

Uso:
- apoio visual
- texto secundário acentuado
- ícones de suporte

---

## `color.dark.brand.accent`
- Hex: `#D08A70`
- Nome: Muted Clay

Uso:
- destaques pontuais
- pequenos indicadores
- elementos estratégicos de identidade

Observação:
Uso contido, sem dominar a interface.

---

# 5.2 Neutral Tokens

## `color.dark.neutral.0`
- `#FFFFFF`

## `color.dark.neutral.50`
- `#F5F7FA`

## `color.dark.neutral.100`
- `#E6EAF0`

## `color.dark.neutral.200`
- `#C5CDD8`

## `color.dark.neutral.300`
- `#9AA6B6`

## `color.dark.neutral.400`
- `#7E8A99`

## `color.dark.neutral.500`
- `#626D79`

## `color.dark.neutral.600`
- `#4B5561`

## `color.dark.neutral.700`
- `#2F3742`

## `color.dark.neutral.800`
- `#1F2630`

## `color.dark.neutral.850`
- `#1A2029`

## `color.dark.neutral.900`
- `#141A22`

## `color.dark.neutral.950`
- `#0F141B`

---

# 5.3 Background Tokens

## `color.dark.bg.canvas`
- `#0F141B`

Uso:
- fundo principal da aplicação

---

## `color.dark.bg.surface`
- `#141A22`

Uso:
- cards
- blocos principais
- painéis

---

## `color.dark.bg.surface-subtle`
- `#1A2029`

Uso:
- superfícies secundárias
- áreas agrupadas
- subtabelas
- filtros

---

## `color.dark.bg.surface-elevated`
- `#1F2630`

Uso:
- dropdowns
- modais
- popovers
- overlays

---

## `color.dark.bg.brand`
- `#8C9AAF`

Uso:
- fundos de ações principais
- botões primários
- destaques institucionais

---

## `color.dark.bg.disabled`
- `#202833`

Uso:
- superfícies desabilitadas

---

# 5.4 Text Tokens

## `color.dark.text.primary`
- `#F5F7FA`

Uso:
- títulos
- textos principais
- labels importantes

---

## `color.dark.text.secondary`
- `#C5CDD8`

Uso:
- subtítulos
- descrições
- textos auxiliares

---

## `color.dark.text.tertiary`
- `#9AA6B6`

Uso:
- placeholders
- legendas
- textos menos prioritários

---

## `color.dark.text.inverse`
- `#0F141B`

Uso:
- texto sobre botões claros ou brand claros

---

## `color.dark.text.brand`
- `#AAB6C8`

Uso:
- links
- indicadores brand
- labels de destaque

---

## `color.dark.text.success`
- `#7ED6A7`

## `color.dark.text.warning`
- `#E2BE68`

## `color.dark.text.error`
- `#E18A8A`

## `color.dark.text.info`
- `#8EB8FF`

---

# 5.5 Border Tokens

## `color.dark.border.default`
- `#2A3340`

Uso:
- divisões principais
- bordas de cards e inputs

---

## `color.dark.border.strong`
- `#344054`

Uso:
- componentes destacados
- separadores com maior presença

---

## `color.dark.border.subtle`
- `#222A35`

Uso:
- divisões discretas
- linhas internas

---

## `color.dark.border.brand`
- `#8C9AAF`

## `color.dark.border.focus`
- `#AAB6C8`

## `color.dark.border.error`
- `#D97A7A`

---

# 5.6 Semantic Tokens

## Success
### `color.dark.success.100`
- `#13261D`

### `color.dark.success.500`
- `#59B583`

### `color.dark.success.700`
- `#7ED6A7`

---

## Warning
### `color.dark.warning.100`
- `#2B220F`

### `color.dark.warning.500`
- `#C89B35`

### `color.dark.warning.700`
- `#E2BE68`

---

## Error
### `color.dark.error.100`
- `#2C1719`

### `color.dark.error.500`
- `#C76A6A`

### `color.dark.error.700`
- `#E18A8A`

---

## Info
### `color.dark.info.100`
- `#152236`

### `color.dark.info.500`
- `#6EA3F7`

### `color.dark.info.700`
- `#8EB8FF`

---

# 6. Component adaptation rules

# 6.1 Buttons

## Primary button
- background: `color.dark.bg.brand`
- text: `color.dark.text.inverse`
- border: none or transparent

## Secondary button
- background: `color.dark.bg.surface`
- text: `color.dark.text.primary`
- border: `color.dark.border.default`

## Ghost button
- background: transparent
- text: `color.dark.text.secondary`

## Hover behavior
- pequenos ajustes de luminosidade
- nunca usar glow exagerado
- evitar saturação excessiva

---

# 6.2 Inputs

## Regras
- fundo mais claro que o canvas
- borda sempre visível
- placeholder com contraste suficiente
- foco claro, mas elegante

## Tokens sugeridos
- background: `color.dark.bg.surface`
- border: `color.dark.border.default`
- text: `color.dark.text.primary`
- placeholder: `color.dark.text.tertiary`
- focus border: `color.dark.border.focus`

---

# 6.3 Cards

## Regras
- precisam separar bem do canvas
- sombra deve ser sutil
- borda ajuda a estruturar

## Tokens sugeridos
- background: `color.dark.bg.surface`
- border: `color.dark.border.subtle`
- shadow: versão reduzida do shadow padrão com baixa opacidade

---

# 6.4 Sidebar

## Regras
- pode usar tom levemente mais escuro que as surfaces
- item ativo deve usar realce contido

## Tokens sugeridos
- background: `#0C1117`
- active item bg: `#1A2029`
- active item text: `color.dark.text.primary`
- inactive item text: `color.dark.text.secondary`

---

# 6.5 Tables

## Regras
- header deve ser distinguível
- linhas devem ter separação suave
- hover com contraste discreto
- densidade visual controlada

## Tokens sugeridos
- table bg: `color.dark.bg.surface`
- header bg: `color.dark.bg.surface-subtle`
- row border: `color.dark.border.subtle`
- hover bg: `#1D2430`

---

# 6.6 Modals and overlays

## Regras
- modal deve destacar-se do canvas
- overlay deve escurecer o contexto sem matar a profundidade

## Tokens sugeridos
- modal bg: `color.dark.bg.surface-elevated`
- modal border: `color.dark.border.default`
- overlay: `rgba(8, 10, 14, 0.56)`

---

# 6.7 Badges and status chips

## Regras
- fundo tonal
- texto semântico claro
- contraste controlado

### Success badge
- bg: `color.dark.success.100`
- text: `color.dark.success.700`

### Warning badge
- bg: `color.dark.warning.100`
- text: `color.dark.warning.700`

### Error badge
- bg: `color.dark.error.100`
- text: `color.dark.error.700`

### Info badge
- bg: `color.dark.info.100`
- text: `color.dark.info.700`

---

# 7. Shadows in dark mode

## Princípio
No dark mode, sombras devem ajudar na profundidade sem desaparecer completamente.

## Tokens sugeridos

### `shadow.dark.xs`
- `0 1px 2px rgba(0, 0, 0, 0.20)`

### `shadow.dark.sm`
- `0 4px 10px rgba(0, 0, 0, 0.22)`

### `shadow.dark.md`
- `0 8px 20px rgba(0, 0, 0, 0.26)`

### `shadow.dark.lg`
- `0 16px 32px rgba(0, 0, 0, 0.30)`

---

# 8. Focus states in dark mode

## Princípio
Focus deve ser extremamente legível, mas refinado.

## Tokens
### `focus.dark.ring.color`
- `rgba(170, 182, 200, 0.32)`

### `focus.dark.ring.width`
- `3px`

### `focus.dark.ring.offset`
- `2px`

---

# 9. Chart color guidance for dark mode

## Regras
- evitar séries muito saturadas
- usar contraste suficiente com fundo escuro
- manter coerência com a paleta institucional

## Sugestão de cores de gráfico
- `#8C9AAF`
- `#D08A70`
- `#7ED6A7`
- `#E2BE68`
- `#8EB8FF`

---

# 10. Accessibility rules

## Regras mínimas
- texto principal deve manter contraste forte com fundo
- textos secundários ainda devem ser legíveis
- não depender só de cor para estado
- hover, focus, disabled e active devem ser distinguíveis
- badges semânticos devem manter leitura clara

---

# 11. Dark mode implementation strategy

## Recomendação técnica
Separar tokens por tema, sem duplicar lógica de componente.

### Estrutura sugerida
- tokens semânticos globais por tema
- componentes referenciam tokens semânticos
- não usar hex direto no componente

---

## Exemplo conceitual
```json
{
  "theme": {
    "light": {
      "bg": {
        "canvas": "#F7F6F2",
        "surface": "#FFFFFF"
      },
      "text": {
        "primary": "#1F2937"
      }
    },
    "dark": {
      "bg": {
        "canvas": "#0F141B",
        "surface": "#141A22"
      },
      "text": {
        "primary": "#F5F7FA"
      }
    }
  }
}
12. Rules for brand preservation in dark mode
O que deve permanecer reconhecível
hierarquia visual
sobriedade da interface
clareza editorial
uso controlado do accent
sensação arquitetônica de estrutura
O que deve ser adaptado
luminosidade da cor primária
contrastes de superfície
texto sobre fundos escuros
bordas e profundidade
13. Anti-patterns
Evitar
fundo preto absoluto em toda a interface
azul vibrante demais
branco puro em excesso
cards indistinguíveis do fundo
bordas inexistentes
excesso de glow
contrastes extremos que cansam
paleta semântica muito berrante
14. Suggested token mapping from light to dark
Background
color.bg.canvas → color.dark.bg.canvas
color.bg.surface → color.dark.bg.surface
Text
color.text.primary → color.dark.text.primary
color.text.secondary → color.dark.text.secondary
Borders
color.border.default → color.dark.border.default
color.border.focus → color.dark.border.focus
Brand
color.brand.primary → color.dark.brand.primary
color.brand.accent → color.dark.brand.accent
15. Summary of the dark mode design language
O dark mode do Prumum deve parecer
refinado
estável
noturno
editorial
técnico com elegância
premium sem teatralidade
16. Resumo executivo

O dark mode do Prumum deve ser uma extensão intencional da identidade visual da marca.

Ele precisa preservar clareza, contraste e sofisticação, ao mesmo tempo em que adapta fundo, surfaces, textos e estados para um ambiente escuro confortável e profissional.

A base deve ser construída com:

tons grafite profundos
superfícies escalonadas
off-whites controlados
brand colors adaptadas
semântica funcional equilibrada