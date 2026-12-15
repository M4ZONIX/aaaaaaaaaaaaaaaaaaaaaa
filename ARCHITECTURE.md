# Architecture Notes

## Request flow

Browser (React/Vite) → same-origin Vercel Function (`/api/chat`) → DreamPrompting OpenAI-compatible endpoint.

The browser never receives the DreamPrompting API key. Server-only credentials are read from `process.env` by `server/dream-prompting.js`.

## Boundaries

- `src/`: browser-only UI, local history and user interaction.
- `api/`: public HTTP function boundaries; validation and response mapping.
- `server/`: server-only integration and HTTP helpers; never imported by browser code.

## Reliability controls in this MVP

- Request method and same-origin checks.
- JSON content-type check and schema validation.
- Up to 24 messages, 8,000 characters per message and 32,000 aggregate characters.
- 12 requests/minute per IP per warm function instance (best effort, not globally consistent).
- Upstream timeout and provider error translation.
- Model list fallback to `auto` if upstream model discovery is unavailable.
- Local storage failure does not block the active chat session.

## Required before a public multi-user launch

1. Add authentication and server-side per-user authorization.
2. Add durable database storage (e.g. managed Postgres) for accounts, conversations and usage.
3. Add distributed rate limiting and quotas with Redis/Upstash.
4. Add abuse detection, moderation policy, observability and alerting.
5. Add privacy policy, terms, retention/deletion controls and backup/restore procedures.
6. Add billing only after server-side usage accounting and idempotent payment webhooks are implemented.

## Data handling

Conversation history is currently stored in each visitor's browser local storage. It is not synchronized across devices and is not protected as account data. Never store secrets or sensitive personal information in it.
