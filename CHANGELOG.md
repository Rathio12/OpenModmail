# Changelog

All notable changes to OpenModmail are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project aims to follow [Semantic Versioning](https://semver.org/) once a first release is published. See [docs/releasing.md](docs/releasing.md).

No release has been published yet. Everything below is on the `main` branch and is unreleased.

## [Unreleased]

### Added

- Threads page: select several threads to claim or close them together, and save the current filters as a named view (kept per user).
- Transcripts: a Download transcript button in the thread details and a /transcript command that replies with a text file.
- Business hours (Settings > General): a customer who opens a thread outside the schedule gets your offline message. Threads are still created.
- Threads page exports the filtered list as CSV (up to 2000 rows, spreadsheet formulas neutralised); in the inbox, j and k move between threads and Escape closes one.
- Inbox category tabs, an open-thread count in the header, and priority and assignee filters folded behind "More filters".
- Slash commands `/status`, `/tag`, `/info` and `/dashboard`; the thread-opened embed links to the thread in the dashboard.
- Several API replicas behind nginx in Docker Compose (`docker-compose.scale.yml`), a WebSocket-only realtime client, and **Settings > Deployment**, which generates the environment lines and a Kustomize overlay for your domain and replica count.
- The bot uses the OpenModmail logo and banner as its Discord avatar and banner until the workspace sets its own.
- A static demo of the dashboard with sample data, built for GitHub Pages.
- Per-server delivery settings: a channel per thread, a public thread inside one channel, or no Discord surface at all, plus name templates for open and closed threads.
- Discord modmail: customers open threads by direct message; staff reply from Discord thread channels, the dashboard or the HTTP API.
- Web dashboard: inbox, thread view, staff, teams and role management, analytics, audit log, webhooks, API keys, branding.
- REST API with OpenAPI docs at `/api/docs`, scoped API keys, and signed webhooks.
- Staff hidden names (alias), Discord account linking, and bot status line.
- Optional `.env` setup for the thread category and Discord role mapping.
- Source attribution headers, `NOTICE`, `COPYRIGHT`, `BRANDING.md`, and a CI attribution check.
- Complete license text (v1.0) with the same Attribution / No-Resale policy.

- Kubernetes manifests (Kustomize) with horizontal autoscaling for the API and dashboard; see `docs/installation/kubernetes.md`.
- Shared rate-limit counters in Redis, so limits hold across several API replicas.
- Black theme, and a personal page background colour in Preferences. The colour is saved on your account and affects only you.

### Changed

- New logo and banners, a plain centred sign-in, an ink sidebar and a yellow accent taken from the logo. The inbox has status tabs and a priority bar on each row.
- Delivery of replies to Discord is event-driven and sends a few DMs concurrently; the idle poll is 10 seconds.
- Retention cleanup deletes in bounded batches.
- Hot-path database indexes for inbox ordering and analytics.

### Security

- Retention deletes re-check the full condition, so a reopened thread is never removed.
