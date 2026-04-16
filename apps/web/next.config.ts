import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@prumum/ui', '@prumum/db', '@prumum/config'],
  // @prumum/api é Nest; importamos apenas o *tipo* AppRouter (erased at build time).
  // typedRoutes ficará ligado quando o conjunto de rotas estabilizar.
  typedRoutes: false,
};

export default config;
