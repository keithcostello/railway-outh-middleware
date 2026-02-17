import fp from 'fastify-plugin';
import { randomUUID } from 'crypto';

type AIAction = {
  action: 'reauthorize_client'|'request_user_consent'|'add_dpop_proof'|'throttle_then_retry'|'fix_request_schema'|'select_alternative_tool'|'try_again_later',
  open_url?: string,
  scopes_needed?: string[],
  required_alg?: string,
  retry_hint_seconds?: number,
  schema_pointer?: string,
  example?: unknown,
  suggested_tools?: string[]
};

function redact(s?: string): string|undefined {
  if (!s) return s;
  return s
    .replace(/Bearer\s+[A-Za-z0-9\-_.]+/g, 'Bearer [redacted]')
    .replace(/(api[_-]?key|token|secret)=([^&\s]+)/ig, '$1=[redacted]');
}

function makeProblem(status: number, type: string, title: string, detail?: string, ai_action?: AIAction) {
  return {
    type,
    title,
    status,
    detail: redact(detail),
    instance: `urn:trace:${randomUUID()}`,
    ...(ai_action ? { ai_action } : {})
  };
}

export default fp(async (app) => {
  app.setErrorHandler((err, req, reply) => {
    const status = (err as any).statusCode || 500;
    const type = (err as any).type || 'https://errors.local/internal';
    const title = (err as any).title || 'Internal Server Error';
    const detail = (err as any).detail || (err as any).message || 'Unexpected error';
    const ai_action = (err as any).ai_action;

    const body = makeProblem(status, type, title, detail, ai_action);
    if (status === 401) reply.header('WWW-Authenticate', 'Bearer realm="mcp"');
    if (status === 429 && (err as any).retryAfter) reply.header('Retry-After', String((err as any).retryAfter));

    req.log.error({ err, problem: body }, 'request_failed');
    reply.type('application/problem+json').code(status).send(body);
  });
});
