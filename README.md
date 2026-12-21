<div align="center">

<img src="docs/assets/banner.svg" alt="OpenModmail banner" width="100%">

<br>

[![License: Attribution / No-Resale](https://img.shields.io/badge/license-Attribution%20%2F%20No--Resale-6c7cff)](LICENSE)
[![Node >= 20](https://img.shields.io/badge/node-%3E%3D20-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.base.json)
[![pnpm workspaces](https://img.shields.io/badge/pnpm-workspaces-F69220?logo=pnpm&logoColor=white)](pnpm-workspace.yaml)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](docs/installation/docker.md)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)](docs/installation/docker.md)
[![discord.js](https://img.shields.io/badge/discord.js-powered-5865F2?logo=discord&logoColor=white)](docs/configuration/discord.md)
[![Docker ready](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](docs/installation/docker.md)
[![Support on Ko-fi](https://img.shields.io/badge/Ko--fi-support-FF5E5B?logo=kofi&logoColor=white)](https://ko-fi.com/derechtealec)
[![CI](https://github.com/Rathio12/OpenModmail/actions/workflows/ci.yml/badge.svg)](https://github.com/Rathio12/OpenModmail/actions/workflows/ci.yml)
[![Docs](https://img.shields.io/badge/docs-read-6c7cff)](docs/README.md)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome%20via%20fork-brightgreen)](CONTRIBUTING.md)
[![GitHub stars](https://img.shields.io/github/stars/Rathio12/OpenModmail?style=social)](https://github.com/Rathio12/OpenModmail)

<h3>Open-source Discord modmail &amp; support platform</h3>

<p>
  <a href="#quick-start">Quick start</a> ·
  <a href="docs/README.md">Documentation</a> ·
  <a href="docs/api/README.md">API</a> ·
  <a href="CONTRIBUTING.md">Contributing</a> ·
  <a href="SECURITY.md">Security</a>
</p>

</div>

---

OpenModmail is a self-hostable modmail and support system for Discord communities. Users send a direct message to your bot, and staff answer from Discord, the web dashboard, or the HTTP API. Every channel writes to one central message service, so each ticket keeps a single, complete history.

## Features

- **Discord DM tickets:** users open a conversation by messaging the bot; staff reply from the same ticket.
- **Web dashboard:** an inbox and conversation view built with React and Vite.
- **HTTP API:** REST endpoints under `/api/v1`, with an OpenAPI reference at `/api/docs`.
- **One message history:** Discord, dashboard, and API messages all pass through one message service.
- **Real-time updates:** dashboard updates are pushed with Socket.IO.
- **Roles and permissions:** Owner, Admin, Staff, and Viewer roles, enforced on the server for every operation.
- **Webhooks:** signed event deliveries with HMAC SHA-256 and automatic retries.
- **API keys:** Bearer tokens (`omk_...`) for integrations.
- **Self-hosted with Docker Compose:** PostgreSQL, Redis, API, bot, and dashboard run as one stack.

## How it works

```mermaid
flowchart LR
    DM["Discord DM"] --> MS
    DASH["Dashboard"] --> MS
    API["HTTP API"] --> MS
    MS["Message Service"] --> PG[("PostgreSQL")]
    MS --> RD[("Redis")]
    RD --> RT["Realtime updates"]
```

All three entry points call the same message service in `packages/core`. Tickets and messages are stored in PostgreSQL. Redis carries realtime events to connected dashboards. See [Architecture](docs/development/architecture.md) for details.

## Quick start

### Docker Compose

**Requirements:** Docker with the Compose plugin, and a Discord application (see [Discord setup](docs/configuration/discord.md)).

```bash
cp .env.example .env
# Edit .env and set POSTGRES_PASSWORD, SESSION_SECRET, DISCORD_TOKEN,
# DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, and APP_URL.
docker compose up -d --build
```

Open **http://localhost:8080** and register the first account. That account becomes the **Owner**.

> [!NOTE]
> The Compose project is named `openmail`. Its containers and volumes are prefixed with `openmail`, and data persists in the `openmail_postgres_data`, `openmail_redis_data`, and `openmail_uploads` volumes.

<details>
<summary><strong>Services started by Compose</strong></summary>

| Service     | Container            | Purpose                                                       |
| ----------- | -------------------- | ------------------------------------------------------------- |
| `postgres`  | `openmail-postgres`  | PostgreSQL 16 database                                        |
| `redis`     | `openmail-redis`     | Redis 7 with append-only persistence                          |
| `migrate`   | `openmail-migrate`   | Applies Prisma migrations, then exits                         |
| `api`       | `openmail-api`       | HTTP API on port 3000 inside the network                      |
| `bot`       | `openmail-bot`       | Discord bot adapter                                           |
| `dashboard` | `openmail-dashboard` | Web dashboard, published on `DASHBOARD_PORT` (default `8080`) |

</details>

Configuration reference: [Environment variables](docs/configuration/environment.md). Backups: [Backups and restore](docs/installation/backups.md).

### Local development

**Requirements:** Node.js 20 or newer, pnpm, and Docker (for PostgreSQL and Redis).

```bash
pnpm install
docker compose -f docker-compose.dev.yml up -d
pnpm --filter @openmodmail/database exec prisma migrate deploy
pnpm dev
```

The development infrastructure exposes PostgreSQL on port `5432` and Redis on host port `6390`. Services run from TypeScript source with `tsx`, so there is no build step during development.

For manual installation without Docker, see [Manual installation](docs/installation/manual.md).

## Project structure

| Path                    | Description                                                     |
| ----------------------- | --------------------------------------------------------------- |
| `apps/api`              | Fastify HTTP API: REST v1, sessions, API keys, webhooks         |
| `apps/bot`              | discord.js adapter for Direct Messages and staff replies        |
| `apps/dashboard`        | React + Vite web dashboard                                      |
| `packages/core`         | Ticket and message services; no Discord or React dependencies   |
| `packages/database`     | Prisma schema, migrations, and database client (PostgreSQL)     |
| `packages/shared`       | Shared ticket, message, and delivery enums                      |
| `packages/permissions`  | Permission list, default role matrix, and check helpers         |
| `packages/integrations` | Integration code                                                |
| `packages/config`       | Shared configuration                                            |
| `packages/ui`           | Shared UI components and design tokens                          |
| `infrastructure/`       | Docker and deployment files                                     |
| `docs/`                 | Installation, configuration, API, and development documentation |

## Roles and permissions

Every operation is checked on the server against the caller's permissions. The default roles are:

| Permission            | Owner | Admin | Staff | Viewer |
| --------------------- | :---: | :---: | :---: | :----: |
| `tickets.read`        |  ✅   |  ✅   |  ✅   |   ✅   |
| `tickets.reply`       |  ✅   |  ✅   |  ✅   |        |
| `tickets.note`        |  ✅   |  ✅   |  ✅   |        |
| `tickets.claim`       |  ✅   |  ✅   |  ✅   |        |
| `tickets.close`       |  ✅   |  ✅   |  ✅   |        |
| `tickets.assign`      |  ✅   |  ✅   |       |        |
| `tickets.delete`      |  ✅   |       |       |        |
| `customers.read`      |  ✅   |  ✅   |  ✅   |   ✅   |
| `staff.read`          |  ✅   |  ✅   |  ✅   |   ✅   |
| `staff.manage`        |  ✅   |  ✅   |       |        |
| `roles.manage`        |  ✅   |  ✅   |       |        |
| `settings.manage`     |  ✅   |  ✅   |       |        |
| `integrations.manage` |  ✅   |  ✅   |       |        |
| `analytics.read`      |  ✅   |  ✅   |  ✅   |   ✅   |
| `audit.read`          |  ✅   |  ✅   |       |        |

Only the **Owner** can delete tickets. Full details are in [Permissions](docs/configuration/permissions.md).

## API overview

- **Base path:** `/api/v1`
- **Authentication:** Bearer API keys (`Authorization: Bearer omk_...`) for integrations, or a session cookie with a CSRF token for the dashboard.
- **Reference:** interactive OpenAPI documentation at `/api/docs`.
- **Errors:** every error response uses the shape `{ "error": { "code": "...", "message": "..." } }`.
- **Idempotency:** `POST` reply requests accept an `Idempotency-Key` header.

```bash
curl -s http://localhost:8080/api/v1/health   # replace with your APP_URL
```

Endpoints, examples, and error codes are documented in the [API reference](docs/api/README.md).

### Webhooks

Webhook deliveries are signed with HMAC SHA-256. Each request includes these headers:

- `x-openmodmail-signature`
- `x-openmodmail-timestamp`
- `x-openmodmail-event`

Verify the signature before you trust a payload. See [Webhooks](docs/api/webhooks.md) for the event list and a Node.js verification example.

## Screenshots

Dashboard screenshots coming soon.

## Documentation

| Topic                 | Link                                                                           |
| --------------------- | ------------------------------------------------------------------------------ |
| Index                 | [docs/README.md](docs/README.md)                                               |
| Docker installation   | [docs/installation/docker.md](docs/installation/docker.md)                     |
| Manual installation   | [docs/installation/manual.md](docs/installation/manual.md)                     |
| Backups and restore   | [docs/installation/backups.md](docs/installation/backups.md)                   |
| Environment variables | [docs/configuration/environment.md](docs/configuration/environment.md)         |
| Discord setup         | [docs/configuration/discord.md](docs/configuration/discord.md)                 |
| Permissions           | [docs/configuration/permissions.md](docs/configuration/permissions.md)         |
| Branding              | [docs/configuration/branding.md](docs/configuration/branding.md)               |
| API reference         | [docs/api/README.md](docs/api/README.md)                                       |
| Webhooks              | [docs/api/webhooks.md](docs/api/webhooks.md)                                   |
| Architecture          | [docs/development/architecture.md](docs/development/architecture.md)           |
| Code contributions    | [docs/development/contributing-code.md](docs/development/contributing-code.md) |

## Credits

Based on OpenModmail - https://github.com/Rathio12/OpenModmail

If you run OpenModmail or build on it, keep this credit in your documentation and show it in your deployment (for example, in an About or footer section).

## License

OpenModmail is released under the **OpenModmail License (Attribution, No-Resale)**. See [LICENSE](LICENSE) for the full text.

In short:

- **Free to use:** you may use, copy, modify, run, host, and distribute the software for any purpose, including commercial purposes.
- **Attribution required:** copies, forks, modified versions, and public deployments must credit "Based on OpenModmail - https://github.com/Rathio12/OpenModmail" in the README or main documentation and in a visible place in the running product.
- **No resale:** you may not sell the software itself, or a modified version of it, as a product (for example, paid downloads, paid license keys, or marketplace listings of the code). Services, custom work, support, and hosting you operate are allowed.
- **No warranty:** the software is provided "as is".

This is a source-available license. It is not an MIT license and it is not an OSI-approved open source license.

## Contributing

Contributions are welcome through forks and pull requests:

1. Fork the repository and create your own branch.
2. Commit your own work and open a pull request.

Maintainers cannot guarantee that any change or idea will be merged. See [CONTRIBUTING.md](CONTRIBUTING.md) for setup, scripts, and the pull request checklist. Please also read the [Code of Conduct](CODE_OF_CONDUCT.md) and report vulnerabilities through [SECURITY.md](SECURITY.md).

## Support & author

OpenModmail is built and maintained by [Rathio12](https://github.com/Rathio12). If it helps you, you can [support the project on Ko-fi](https://ko-fi.com/derechtealec).

Also from the author: [CorlBot](https://corlbot.net).
