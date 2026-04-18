import 'reflect-metadata';
import express, { type Express } from 'express';
import cors from 'cors';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter, type NestExpressApplication } from '@nestjs/platform-express';
import { createExpressMiddleware } from '@trpc/server/adapters/express';
import { AppModule } from './app.module';
import { appRouter } from './trpc/app.router';
import { createTrpcContext } from './trpc/context';

function getAllowedOrigins(): string[] {
  const origins = new Set<string>([
    'http://localhost:3000',
    'http://localhost:3001',
    'https://admin.prumum.com',
  ]);
  const webUrl = process.env.WEB_URL;
  if (webUrl) {
    origins.add(webUrl);
    origins.add(webUrl.replace('://www.', '://'));
    if (!webUrl.includes('://www.')) origins.add(webUrl.replace('://', '://www.'));
  }
  const adminUrl = process.env.ADMIN_URL;
  if (adminUrl) {
    origins.add(adminUrl);
  }
  if (process.env.VERCEL_URL) {
    origins.add(`https://${process.env.VERCEL_URL}`);
  }
  return [...origins];
}

/**
 * Cria a app Nest sobre um Express e monta o adapter tRPC em /trpc.
 * Reusável tanto por `main.ts` (dev local) quanto pelo handler Vercel.
 *
 * CORS é montado no Express ANTES do tRPC e do NestJS, garantindo que
 * preflight OPTIONS seja respondido antes de qualquer handler de rota.
 */
export async function createServer(): Promise<Express> {
  const server = express();
  const allowedOrigins = getAllowedOrigins();

  // CORS global no Express — precisa vir ANTES do tRPC middleware,
  // senão o OPTIONS preflight cai no tRPC e retorna 415 sem headers CORS.
  server.use(cors({ origin: allowedOrigins, credentials: true }));

  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    new ExpressAdapter(server),
    { cors: false }, // desliga CORS do Nest — já está no Express acima
  );

  server.use(
    '/trpc',
    createExpressMiddleware({
      router: appRouter,
      createContext: createTrpcContext,
    }),
  );

  await app.init();
  return server;
}
