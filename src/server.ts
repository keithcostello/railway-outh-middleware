import Fastify from 'fastify';
import pino from 'pino';
import errorControl from './plugins/error-control.js';
import opsPlugin from './plugins/ops.js';
import authPlugin from './plugins/auth.js';
import policyPlugin from './plugins/policy.js';
import mcpPlugin from './plugins/mcp.js';

const log = pino({ level: process.env.LOG_LEVEL || 'info' });
const app = Fastify({ logger: log });

await app.register(errorControl);
await app.register(opsPlugin);
await app.register(authPlugin);
await app.register(policyPlugin);
await app.register(mcpPlugin);

const port = Number(process.env.PORT || 8080);
const host = process.env.HOST || '0.0.0.0';

app.listen({ port, host }).then(() => {
  app.log.info({ port, host }, 'middleware_up');
}).catch((err) => {
  app.log.error(err);
  process.exit(1);
});
