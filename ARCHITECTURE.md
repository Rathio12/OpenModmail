# Architecture Decisions

- **Stack:** Node/TS, Fastify, discord.js, Prisma + PostgreSQL, Redis, React + Vite, Socket.IO (per master spec). Date: 2026-12-21.
- **Dependency rule:** `core` has no dependency on discord.js or React. Adapters (bot, API, dashboard) call core services only; no ticket logic in Discord event handlers.
- **Single message service:** every message from every source goes through one core service (idempotency key per source event, internal notes never delivered to Discord).
- **Permissions:** string permissions in `@openmodmail/permissions`; enforced server-side on every operation; default roles Owner/Admin/Staff/Viewer. Only Owner holds `tickets.delete`.
- **Workspace packages** export TS source directly (`main: ./src/index.ts`) until a build step is needed.
- **License:** custom "Attribution, No-Resale" license (not MIT, per owner): commercial use of things built with it is allowed, credit to github.com/Rathio12/OpenModmail required, selling the software itself is forbidden. Contributions via forks/PRs, no merge guarantee. Date: 2026-12-21.
