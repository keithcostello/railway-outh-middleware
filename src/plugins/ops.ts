import fp from 'fastify-plugin';
import underPressure from '@fastify/under-pressure';

export default fp(async (app) => {
  await app.register(underPressure, { maxEventLoopDelay: 1500, message: 'overloaded' });
  app.get('/health', async () => ({ status: 'ok', issuer: process.env.ISSUER ?? null }));
  app.get('/metrics', async () => ({ note: 'wire a Prometheus exporter if desired' }));
});
