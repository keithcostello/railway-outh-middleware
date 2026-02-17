# Railway OAuth Middleware

Connect **ChatGPT Apps** to **Composio MCP servers** with:
- OAuth 2.1 / OIDC issuer (PKCE S256)
- Dynamic MCP tool discovery (TTL cache)
- MCP tool proxy with policy enforcement
- **AI-actionable errors** via RFC 9457 `application/problem+json` + `ai_action`
- DB-free MVP (env-driven config)

Generated: 2026-02-17T14:10:37.198833Z

## Quickstart (local)
```bash
npm i
npm run dev
```
See `/docs` and `/openapi.yaml`.
