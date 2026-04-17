/**
 * Layout raiz do /cliente — NÃO tem guard.
 * O guard fica no layout do route group (portal).
 * /cliente/entrar fica fora do guard.
 */
export default function ClienteRootLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
