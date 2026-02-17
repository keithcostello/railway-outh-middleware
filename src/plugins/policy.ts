import fp from 'fastify-plugin';
import { z } from 'zod';

const PolicySchema = z.record(z.string(), z.object({
  servers: z.record(z.string(), z.union([z.array(z.string()), z.literal('*')]))
}));

function allowed(policy: any, clientId: string, serverId: string, toolName: string): boolean {
  const c = policy?.[clientId];
  const entry = c?.servers?.[serverId];
  if (!entry) return false;
  if (entry === '*') return true;
  return Array.isArray(entry) && entry.includes(toolName);
}

export default fp(async (app) => {
  let policy: any = {};
  app.decorate('policy', {
    load() {
      policy = PolicySchema.parse(JSON.parse(process.env.POLICY_JSON || '{}'));
      app.log.info({ clientIds: Object.keys(policy) }, 'policy_loaded');
    },
    isAllowed(clientId: string, serverId: string, toolName: string) {
      return allowed(policy, clientId, serverId, toolName);
    }
  });
  (app as any).policy.load();
});

declare module 'fastify' {
  interface FastifyInstance {
    policy: { load(): void; isAllowed(clientId: string, serverId: string, toolName: string): boolean; }
  }
}
