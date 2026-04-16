import { router, publicProcedure } from '../trpc';

export const healthRouter = router({
  ping: publicProcedure.query(() => ({
    ok: true,
    service: 'prumum-api',
    ts: new Date().toISOString(),
  })),
});
