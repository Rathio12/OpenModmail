# OpenModmail Documentation

Welcome to the OpenModmail documentation. Start with the section that matches what you want to do.

## Installation

| Guide                                          | Use it to                                          |
| ---------------------------------------------- | -------------------------------------------------- |
| [Docker Compose](installation/docker.md)       | Run the full stack with one command                |
| [Manual installation](installation/manual.md)  | Run the services yourself with Node.js and pnpm    |
| [Backups and restore](installation/backups.md) | Back up and restore PostgreSQL, Redis, and uploads |

## Configuration

| Guide                                                 | Use it to                                                |
| ----------------------------------------------------- | -------------------------------------------------------- |
| [Environment variables](configuration/environment.md) | Look up every setting and its default                    |
| [Discord setup](configuration/discord.md)             | Create the Discord application, bot, and OAuth2 settings |
| [Permissions and roles](configuration/permissions.md) | Understand what each role can do                         |
| [Branding](configuration/branding.md)                 | Change the bot name, logo, banner, and accent color      |

## API

| Guide                          | Use it to                                           |
| ------------------------------ | --------------------------------------------------- |
| [API reference](api/README.md) | Authenticate, paginate, and call the REST endpoints |
| [Webhooks](api/webhooks.md)    | Receive signed event notifications                  |

The interactive OpenAPI reference is served by your instance at `/api/docs`.

## Help

| Guide                                 | Use it to                                     |
| ------------------------------------- | --------------------------------------------- |
| [Troubleshooting](troubleshooting.md) | Fix common install, Discord and dev problems  |
| [FAQ](faq.md)                         | Quick answers about scope, licensing, privacy |

## Development

| Guide                                                 | Use it to                                                         |
| ----------------------------------------------------- | ----------------------------------------------------------------- |
| [Architecture](../ARCHITECTURE.md)                    | Understand the message service, events, delivery, and permissions |
| [Contributing code](development/contributing-code.md) | Set up a development environment and follow project conventions   |

For community guidelines, see [CONTRIBUTING.md](../CONTRIBUTING.md), [SECURITY.md](../SECURITY.md), and [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md).
