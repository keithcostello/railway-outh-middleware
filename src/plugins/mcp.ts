import fp from 'fastify-plugin';
import { z } from 'zod';
import { fetch } from 'undici';

const cache: Record<string, { ts: number; tools: any[] }> = {};
const ttlMs = Number(process.env.MCP_CACHE_TTL_MS || 5 * 60 * 1000);

export default fp(async (app) => {
  const ServerParams = z.object({ serverId: z.string().min(1) });
  const InvokeParams = z.object({ serverId: z.string().min(1), toolName: z.string().min(1) });

  app.get('/mcp/:serverId/tools', async (req) => {
    const { serverId } = ServerParams.parse(req.params);
    const now = Date.now();
    if (!cache[serverId] || (now - cache[serverId].ts) > ttlMs) {
      const base = (process.env.MCP_SERVER_URL || '').replace(/\/$/, '');
      if (!base) throw { statusCode: 500, type: 'https://errors.local/config/missing', title: 'MCP_SERVER_URL missing' };
      const res = await fetch(base + '/tools', {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${process.env.COMPOSIO_API_KEY || ''}` }
      });
      if (!res.ok) {
        throw { statusCode: 503, type: 'https://errors.local/upstream/unavailable', title: 'MCP server unavailable', detail: await res.text(),
          ai_action: { action: 'try_again_later' } };
      }
      const data: any = await res.json();
      const tools = (data.tools || []).map((t: any) => ({
        name: t.name,
        description: t.description,
        input_schema: t.input_schema
      }));
      cache[serverId] = { ts: now, tools };
    }
    return { serverId, tools: cache[serverId].tools, fetchedAt: cache[serverId].ts };
  });

  app.post('/mcp/:serverId/:toolName', async (req) => {
    const { serverId, toolName } = InvokeParams.parse(req.params);

    // For MVP, identify clientId via header; in prod use JWT client_id/aud mapping.
    const clientId = String(req.headers['x-client-id'] || 'unknown');

    if (!(app as any).policy.isAllowed(clientId, serverId, toolName)) {
      throw {
        statusCode: 403,
        type: 'https://errors.local/policy/denied',
        title: 'Policy denied',
        ai_action: { action: 'select_alternative_tool', suggested_tools: (cache[serverId]?.tools || []).map(t => t.name) }
      };
    }

    const base = (process.env.MCP_SERVER_URL || '').replace(/\/$/, '');
    const res = await fetch(base + '/tools/' + encodeURIComponent(toolName), {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.COMPOSIO_API_KEY || ''}`,
        'content-type': 'application/json'
      },
      body: JSON.stringify(req.body ?? {})
    });

    if (res.status === 429) {
      throw {
        statusCode: 429,
        type: 'https://errors.local/upstream/rate-limited',
        title: 'Rate limited',
        retryAfter: 15,
        ai_action: { action: 'throttle_then_retry', retry_hint_seconds: 15 }
      };
    }
    if (!res.ok) {
      throw {
        statusCode: 503,
        type: 'https://errors.local/upstream/unavailable',
        title: 'Upstream error',
        detail: await res.text(),
        ai_action: { action: 'try_again_later' }
      };
    }
    return await res.json();
  });
});
