# AGENTS.md

- Package manager: pnpm. Node version in `.nvmrc`.
- Before pushing: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
- Tests need a local Postgres; `TEST_DATABASE_URL` must point at a database whose name ends in `_test` (it is dropped and recreated).
- Neon pooled connections: keep `prepare: false` in `worker/src/db.ts`.
- Schema changes go in a new numbered file under `migrations/`; never edit an applied migration.
- User-facing copy is Turkish first; translations live in `shared/i18n.ts`.
