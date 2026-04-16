# design-tokens.md

# Prumum — Design Tokens

## Objetivo
Definir os tokens visuais base do Prumum para garantir consistência entre branding, UI design e implementação frontend.

Esses tokens devem servir como referência única para designers e desenvolvedores.

---

## Princípios
Os tokens do Prumum devem sustentar uma interface:

- limpa
- precisa
- arquitetônica
- elegante
- previsível
- consistente

A base visual deve privilegiar neutralidade, clareza e sofisticação silenciosa.

---

# 1. Color Tokens

## Brand Colors

### `color.brand.primary`
- Hex: `#2F3A4A`
- Nome: Graphite Blue

Uso:
- botões primários
- links principais
- itens ativos de navegação
- ícones de destaque
- elementos centrais da identidade

---

### `color.brand.secondary`
- Hex: `#6B7280`
- Nome: Stone Gray

Uso:
- apoio visual
- textos secundários
- bordas médias
- elementos neutros de suporte

---

### `color.brand.accent`
- Hex: `#C46A4A`
- Nome: Muted Terracotta

Uso:
- destaques pontuais
- indicadores especiais
- pequenos focos de atenção
- elementos de identidade visual

Observação:
Uso controlado. Não deve dominar a interface.

---

## Neutral Colors

### `color.neutral.0`
- Hex: `#FFFFFF`

### `color.neutral.50`
- Hex: `#F9FAFB`

### `color.neutral.100`
- Hex: `#F7F6F2`

### `color.neutral.200`
- Hex: `#E5E7EB`

### `color.neutral.300`
- Hex: `#D0D5DD`

### `color.neutral.400`
- Hex: `#98A2B3`

### `color.neutral.500`
- Hex: `#667085`

### `color.neutral.600`
- Hex: `#475467`

### `color.neutral.700`
- Hex: `#344054`

### `color.neutral.800`
- Hex: `#1F2937`

### `color.neutral.900`
- Hex: `#101828`

---

## Semantic Colors

### Success
- `color.success.100`: `#ECFDF3`
- `color.success.500`: `#2E7D5B`
- `color.success.700`: `#1F5D43`

### Warning
- `color.warning.100`: `#FFF7E6`
- `color.warning.500`: `#C58A1C`
- `color.warning.700`: `#8A6112`

### Error
- `color.error.100`: `#FEF3F2`
- `color.error.500`: `#B54747`
- `color.error.700`: `#8F2D2D`

### Info
- `color.info.100`: `#EFF8FF`
- `color.info.500`: `#3B82F6`
- `color.info.700`: `#1D4ED8`

---

## Background Tokens

### `color.bg.canvas`
- `#F7F6F2`

### `color.bg.surface`
- `#FFFFFF`

### `color.bg.surface-subtle`
- `#F9FAFB`

### `color.bg.brand`
- `#2F3A4A`

### `color.bg.disabled`
- `#F2F4F7`

---

## Text Tokens

### `color.text.primary`
- `#1F2937`

### `color.text.secondary`
- `#667085`

### `color.text.tertiary`
- `#98A2B3`

### `color.text.inverse`
- `#FFFFFF`

### `color.text.brand`
- `#2F3A4A`

### `color.text.error`
- `#B54747`

### `color.text.success`
- `#2E7D5B`

---

## Border Tokens

### `color.border.default`
- `#E5E7EB`

### `color.border.strong`
- `#D0D5DD`

### `color.border.brand`
- `#2F3A4A`

### `color.border.focus`
- `#2F3A4A`

### `color.border.error`
- `#B54747`

---

# 2. Typography Tokens

## Font Families

### `font.family.base`
`"Inter", sans-serif`

Uso:
- interface completa
- tabelas
- inputs
- navegação
- dashboards

### `font.family.display`
`"Manrope", "Inter", sans-serif`

Uso:
- headlines de landing page
- branding institucional
- destaques editoriais

---

## Font Weights

### `font.weight.regular`
- `400`

### `font.weight.medium`
- `500`

### `font.weight.semibold`
- `600`

### `font.weight.bold`
- `700`

---

## Font Sizes

### `font.size.xs`
- `12px`

### `font.size.sm`
- `14px`

### `font.size.md`
- `16px`

### `font.size.lg`
- `18px`

### `font.size.xl`
- `20px`

### `font.size.2xl`
- `24px`

### `font.size.3xl`
- `30px`

### `font.size.4xl`
- `36px`

---

## Line Heights

### `font.lineHeight.tight`
- `1.2`

### `font.lineHeight.normal`
- `1.5`

### `font.lineHeight.relaxed`
- `1.7`

---

## Typography Roles

### `typography.display.lg`
- font-family: `font.family.display`
- font-size: `36px`
- font-weight: `600`
- line-height: `1.2`

### `typography.display.md`
- font-family: `font.family.display`
- font-size: `30px`
- font-weight: `600`
- line-height: `1.2`

### `typography.heading.lg`
- font-family: `font.family.base`
- font-size: `24px`
- font-weight: `600`
- line-height: `1.3`

### `typography.heading.md`
- font-family: `font.family.base`
- font-size: `20px`
- font-weight: `600`
- line-height: `1.3`

### `typography.heading.sm`
- font-family: `font.family.base`
- font-size: `18px`
- font-weight: `600`
- line-height: `1.4`

### `typography.body.lg`
- font-family: `font.family.base`
- font-size: `18px`
- font-weight: `400`
- line-height: `1.6`

### `typography.body.md`
- font-family: `font.family.base`
- font-size: `16px`
- font-weight: `400`
- line-height: `1.5`

### `typography.body.sm`
- font-family: `font.family.base`
- font-size: `14px`
- font-weight: `400`
- line-height: `1.5`

### `typography.caption`
- font-family: `font.family.base`
- font-size: `12px`
- font-weight: `400`
- line-height: `1.4`

### `typography.label`
- font-family: `font.family.base`
- font-size: `14px`
- font-weight: `500`
- line-height: `1.4`

---

# 3. Spacing Tokens

## Base Scale
O sistema de spacing do Prumum deve seguir uma escala simples e previsível baseada em múltiplos de 4.

### `space.0`
- `0px`

### `space.1`
- `4px`

### `space.2`
- `8px`

### `space.3`
- `12px`

### `space.4`
- `16px`

### `space.5`
- `20px`

### `space.6`
- `24px`

### `space.8`
- `32px`

### `space.10`
- `40px`

### `space.12`
- `48px`

### `space.16`
- `64px`

### `space.20`
- `80px`

### `space.24`
- `96px`

---

## Spacing Usage
- espaçamento interno de inputs: `space.3` a `space.4`
- gap entre elementos pequenos: `space.2` ou `space.3`
- gap entre seções de card: `space.4` ou `space.6`
- padding padrão de cards: `space.6`
- padding de páginas: `space.8` ou `space.10`

---

# 4. Radius Tokens

### `radius.none`
- `0px`

### `radius.sm`
- `8px`

### `radius.md`
- `10px`

### `radius.lg`
- `12px`

### `radius.xl`
- `16px`

### `radius.2xl`
- `20px`

### `radius.full`
- `9999px`

---

## Radius Usage
- inputs: `radius.md`
- botões: `radius.md`
- cards: `radius.lg`
- modais: `radius.xl`
- badges/chips pill: `radius.full`

---

# 5. Shadow Tokens

## Sombra base
Sombras devem ser discretas e elegantes.

### `shadow.xs`
- `0 1px 2px rgba(16, 24, 40, 0.04)`

### `shadow.sm`
- `0 2px 8px rgba(16, 24, 40, 0.06)`

### `shadow.md`
- `0 4px 20px rgba(15, 23, 42, 0.06)`

### `shadow.lg`
- `0 10px 30px rgba(15, 23, 42, 0.08)`

### `shadow.xl`
- `0 20px 40px rgba(15, 23, 42, 0.10)`

---

## Shadow Usage
- cards comuns: `shadow.sm` ou `shadow.md`
- dropdowns: `shadow.md`
- modais: `shadow.lg`
- hover elevado: subir um nível de sombra

---

# 6. Border Tokens

### `border.width.none`
- `0px`

### `border.width.hairline`
- `1px`

### `border.width.medium`
- `1.5px`

### `border.width.strong`
- `2px`

---

# 7. Opacity Tokens

### `opacity.0`
- `0`

### `opacity.25`
- `0.25`

### `opacity.50`
- `0.5`

### `opacity.75`
- `0.75`

### `opacity.100`
- `1`

---

# 8. Motion Tokens

## Duration

### `motion.duration.fast`
- `120ms`

### `motion.duration.normal`
- `180ms`

### `motion.duration.slow`
- `240ms`

---

## Easing

### `motion.easing.standard`
- `ease`

### `motion.easing.enter`
- `ease-out`

### `motion.easing.exit`
- `ease-in`

---

## Motion Principles
- transições curtas
- sem exagero
- foco em feedback funcional
- animação deve apoiar clareza, não chamar mais atenção que o conteúdo

---

# 9. Z-Index Tokens

### `z.base`
- `0`

### `z.dropdown`
- `100`

### `z.sticky`
- `200`

### `z.overlay`
- `300`

### `z.modal`
- `400`

### `z.toast`
- `500`

### `z.tooltip`
- `600`

---

# 10. Component Foundation Tokens

## Button

### Altura
- `button.height.sm`: `36px`
- `button.height.md`: `40px`
- `button.height.lg`: `48px`

### Padding horizontal
- `button.paddingX.sm`: `12px`
- `button.paddingX.md`: `16px`
- `button.paddingX.lg`: `20px`

### Font
- `button.font.size`: `14px`
- `button.font.weight`: `500`

---

## Input

### Altura
- `input.height.md`: `44px`
- `input.height.lg`: `48px`

### Padding
- `input.paddingX`: `16px`
- `input.paddingY`: `12px`

### Border Radius
- `input.radius`: `10px`

---

## Card

### Padding
- `card.padding.sm`: `16px`
- `card.padding.md`: `24px`
- `card.padding.lg`: `32px`

### Radius
- `card.radius`: `12px`

### Shadow
- `card.shadow`: `shadow.sm`

---

## Modal

### Radius
- `modal.radius`: `16px`

### Shadow
- `modal.shadow`: `shadow.lg`

### Max widths
- `modal.maxWidth.sm`: `480px`
- `modal.maxWidth.md`: `640px`
- `modal.maxWidth.lg`: `800px`

---

# 11. Layout Tokens

## Container Widths

### `container.sm`
- `640px`

### `container.md`
- `768px`

### `container.lg`
- `1024px`

### `container.xl`
- `1280px`

### `container.2xl`
- `1440px`

---

## Sidebar

### `layout.sidebar.width`
- `264px`

### `layout.sidebar.collapsedWidth`
- `80px`

---

## Topbar

### `layout.topbar.height`
- `72px`

---

# 12. State Tokens

## Focus Ring

### `focus.ring.color`
- `rgba(47, 58, 74, 0.18)`

### `focus.ring.width`
- `3px`

### `focus.ring.offset`
- `2px`

---

## Disabled
- background: `#F2F4F7`
- text: `#98A2B3`
- border: `#E5E7EB`
- opacity: `0.65`

---

## Hover
Princípio:
- pequenos ajustes de sombra
- leve alteração de fundo
- nenhuma transformação agressiva

---

# 13. Token Usage Rules

## Regras gerais
- usar sempre tokens, nunca valores soltos em componentes
- evitar criar exceções sem necessidade real
- manter consistência entre design e código
- novos tokens só devem ser adicionados quando houver padrão recorrente
- semântica deve ter prioridade sobre nome visual isolado

---

## Prioridade de uso
1. tokens semânticos
2. tokens de fundação
3. exceções documentadas

Exemplo:
Preferir `color.text.primary` em vez de usar `#1F2937` diretamente.

---

# 14. Exemplo de estrutura para implementação

## Exemplo em JSON
```json
{
  "color": {
    "brand": {
      "primary": "#2F3A4A",
      "secondary": "#6B7280",
      "accent": "#C46A4A"
    },
    "text": {
      "primary": "#1F2937",
      "secondary": "#667085",
      "inverse": "#FFFFFF"
    },
    "bg": {
      "canvas": "#F7F6F2",
      "surface": "#FFFFFF"
    },
    "border": {
      "default": "#E5E7EB",
      "focus": "#2F3A4A"
    }
  },
  "radius": {
    "md": "10px",
    "lg": "12px",
    "xl": "16px"
  },
  "space": {
    "1": "4px",
    "2": "8px",
    "4": "16px",
    "6": "24px",
    "8": "32px"
  }
}