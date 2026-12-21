# Development Progress

_Last updated: 2026-12-21_

## Completed and verified
- Monorepo (pnpm workspaces, strict TS, ESLint, Prettier, Vitest, `tsx` as the TS runner).
- `@openmodmail/database`: Prisma schema + migrations (users, sessions, workspaces, roles, tickets, messages with idempotency keys, delivery outbox, API keys, webhooks, notifications, audit log).
- `@openmodmail/core`: ticket service, central message service (idempotent, internal notes never deliverable), delivery outbox with leases (`FOR UPDATE SKIP LOCKED`), webhooks (HMAC-signed, retries, SSRF guard), notifications (deduped), staff/roles/teams, API keys, analytics, audit, event bus (Redis).
- `apps/api`: Fastify, cookie sessions (hashed tokens), CSRF + Origin checks, Argon2id, login lockout, rate limiting, API-key auth with scopes, Socket.IO (authenticated, permission-checked rooms), uploads, OpenAPI at `/api/docs`. 8 integration tests against real Postgres.
- `apps/bot`: discord.js adapter built on core services (DM -> ticket, staff channels, slash commands, delivery worker, branding sync). 26 unit tests for the pure logic. **Not tested against real Discord.**
- Docs, README, GitHub templates, CI workflow, Docker Compose (project `openmail`).

## In progress
- `apps/dashboard` + `packages/ui` (shell, auth pages, overview, inbox, tickets done first; remaining pages after).

## Known issues / limits
- Password reset links are written to the API log (no mail transport yet).
- Message delivery to Discord is at-least-once; a crash between sending a DM and marking it delivered can duplicate it.
- Uploads are served by capability URL (unguessable name) so Discord users can open them.
- The bot needs the Message Content and Server Members privileged intents.
- Webhook SSRF check resolves DNS at send time; it does not pin the resolved IP.
- The Docker images have not been built yet in CI.

## Next
1. Finish dashboard pages (customers, staff, teams, roles, analytics, activity, settings, account).
2. Build and smoke-test the Docker stack.
3. Push to GitHub, enable repo settings.
