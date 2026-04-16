import { createServer } from './bootstrap';

async function start() {
  const server = await createServer();
  const port = Number(process.env.API_PORT ?? process.env.PORT ?? 4000);
  server.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`[prumum/api] listening on http://localhost:${port}`);
  });
}

start().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[prumum/api] failed to start', err);
  process.exit(1);
});
