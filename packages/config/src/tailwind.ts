/**
 * Prumum — Tailwind helper
 *
 * Tailwind v4 é CSS-first: a configuração vive em `tokens.css` via `@theme`.
 * Este arquivo exporta apenas constantes úteis (ex: breakpoints, container widths)
 * para quem precisar referenciá-las fora do CSS.
 */

export const containers = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1440px',
} as const;

export const spacing = {
  0: '0px',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
  20: '80px',
  24: '96px',
} as const;

export const fontSizes = {
  xs: '12px',
  sm: '14px',
  md: '16px',
  lg: '18px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '30px',
  '4xl': '36px',
} as const;

export const typographyRoles = {
  displayLg: { size: '36px', weight: 600, lineHeight: '1.2', family: 'display' },
  displayMd: { size: '30px', weight: 600, lineHeight: '1.2', family: 'display' },
  headingLg: { size: '24px', weight: 600, lineHeight: '1.3', family: 'sans' },
  headingMd: { size: '20px', weight: 600, lineHeight: '1.3', family: 'sans' },
  headingSm: { size: '18px', weight: 600, lineHeight: '1.4', family: 'sans' },
  bodyLg: { size: '18px', weight: 400, lineHeight: '1.6', family: 'sans' },
  bodyMd: { size: '16px', weight: 400, lineHeight: '1.5', family: 'sans' },
  bodySm: { size: '14px', weight: 400, lineHeight: '1.5', family: 'sans' },
  caption: { size: '12px', weight: 400, lineHeight: '1.4', family: 'sans' },
  label: { size: '14px', weight: 500, lineHeight: '1.4', family: 'sans' },
} as const;
