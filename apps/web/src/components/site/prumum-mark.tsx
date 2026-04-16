import type { SVGProps } from 'react';

/**
 * Marca visual do Prumum — um eixo vertical com travessão horizontal,
 * referência direta à ideia de "prumo" / alinhamento arquitetônico.
 *
 * Usa currentColor para herdar cor do contexto.
 */
export function PrumumMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Prumum"
      {...props}
    >
      {/* linha vertical do prumo */}
      <line
        x1="12"
        y1="2"
        x2="12"
        y2="20"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* peso / travessão */}
      <path
        d="M9 20 L12 23 L15 20 Z"
        fill="currentColor"
      />
      {/* nivelamento superior */}
      <line
        x1="8"
        y1="4"
        x2="16"
        y2="4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
