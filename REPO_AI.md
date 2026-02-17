# REPO_AI — Project Expert

This repository implements a Railway-hosted OAuth middleware bridging ChatGPT Apps and Composio MCP servers.

## Non-negotiables
- OAuth2.1 + OIDC issuer, Auth Code + **PKCE S256** only
- Dynamic MCP tool list adaptation
- Policy deny-by-default
- Errors are **AI-actionable**: RFC 9457 problem+json with `ai_action`
- UAT success: ChatGPT App can OAuth -> list tools -> invoke a **no-auth** MCP tool

## How to use me
- When asked "how do I …" point to: `/openapi.yaml`, `/docs`, and `/src/plugins/*`
- Keep changes modular (plugins). Error-control stays isolated.
- Never leak secrets; redact in logs & problems.
