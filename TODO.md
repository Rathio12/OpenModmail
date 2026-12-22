# TODO

- [x] Database schema, core services, API, bot, docs, CI
- [x] Dashboard: all pages
- [x] Build and smoke-test Docker Compose stack
- [x] SMTP support for password reset emails (untested against a real mail server)
- [x] SEO for the landing page
- [ ] Real-Discord end-to-end test of the bot
- [ ] Enable branch protection and Pages once the repo is public
- [ ] Screenshots for the README
- [ ] Focus trap for the mobile drawer

## Dependency advisories (from `pnpm audit --prod`)

Fixed: nodemailer (now 10.x), `@fastify/static` (override to 11.x), zod 3.25, react-router-dom 6.30.

Still open, each needs a major upgrade that must be tested before merging:

- [ ] zod 3 to 4 (memory exhaustion on oversized input; the API validates request bodies with zod, which is limited by the body size cap)
- [ ] react-router 6 to 7 (ReDoS in `matchPath`; client-side only)
- [ ] Prisma CLI transitive `effect` and `deepmerge-ts` (build-time tooling, not used at request time)

The weekly **Dependency audit** workflow stays red until these are resolved. That is intentional.
