/**
 * Vercel Serverless Function entry — usa o bundle único produzido por esbuild
 * (apps/api/dist/bundle.cjs) que inclui NestJS, Express, tRPC e todas as deps
 * estáticas. Evita problemas do NFT não rastreando require() dinâmico do
 * NestJS DI container.
 */
'use strict';

const { createServer } = require('../dist/bundle.cjs');

let serverPromise = null;

module.exports = async function handler(req, res) {
  try {
    if (!serverPromise) serverPromise = createServer();
    const server = await serverPromise;
    return server(req, res);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error('[prumum/api] handler error:', err);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: err.message || 'internal error' }));
  }
};
