# Development Progress

_Last updated: 2026-12-21_

## Completed

- Phase 1–2: pnpm monorepo (apps/, packages/), strict TS base config, ESLint (flat, no-explicit-any), Prettier, Vitest.
- `@openmodmail/shared`: ticket/message enums.
- `@openmodmail/permissions`: permission list, default role matrix, check helpers (4 tests passing).
- `core` and `config` are empty placeholders (`export {}`).

## Verified

`pnpm typecheck`, `pnpm lint`, `pnpm test` all pass.

## Not started

database (Prisma schema), design system CSS, auth, dashboard, tickets, Discord bot, API, Socket.IO, Docker, docs, CI.

## Known issues

- pnpm 11 requires `allowBuilds` in pnpm-workspace.yaml (esbuild enabled).

## Next

1. packages/database: Prisma schema (users, sessions, workspaces, roles, tickets, messages, customers, API keys, webhooks, audit log).
2. packages/ui + dashboard: CSS design tokens and layouts.
3. apps/api: Fastify + auth.
