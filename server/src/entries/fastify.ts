// Fastify entry: local development now, Oman Data Park later. Same router and context as Vercel.
import { fastifyTRPCPlugin, type FastifyTRPCPluginOptions } from '@trpc/server/adapters/fastify';
import Fastify, { type FastifyInstance } from 'fastify';
import type { IncomingHttpHeaders } from 'node:http';
import { createContext, type Deps } from '../context.js';
import { health } from '../rest/health.js';
import { appRouter, type AppRouter } from '../router.js';
import { logUnexpected } from '../trpc.js';

function toHeaders(h: IncomingHttpHeaders): Headers {
  const out = new Headers();
  for (const [k, v] of Object.entries(h)) {
    if (Array.isArray(v)) v.forEach((x) => out.append(k, x));
    else if (v !== undefined) out.set(k, v);
  }
  return out;
}

export function buildServer(deps: Deps): FastifyInstance {
  // maxParamLength: batched tRPC calls put several procedure names in one path segment.
  const app = Fastify({ logger: deps.env.NODE_ENV === 'development', routerOptions: { maxParamLength: 5000 } });

  const trpcOptions: FastifyTRPCPluginOptions<AppRouter>['trpcOptions'] = {
    router: appRouter,
    createContext: ({ req, res }) => createContext(deps, toHeaders(req.headers), (c) => void res.header('set-cookie', c)),
    onError: logUnexpected,
  };
  app.register(fastifyTRPCPlugin, { prefix: '/api/trpc', trpcOptions });

  app.get('/api/health', async (_req, reply) => {
    const r = await health(deps);
    return reply.code(r.status).header('cache-control', 'no-store').send(r.body);
  });

  return app;
}
