import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@prumum/ui', '@prumum/db', '@prumum/config'],
};

export default nextConfig;
