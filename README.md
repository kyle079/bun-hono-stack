# bun-hono-stack

A TypeScript stack where each thing is defined once and everything else is derived from it: Drizzle tables produce the Zod schemas, Hono routes produce the typed client, and the web app uses both.

- Bun (runtime and package manager), Turborepo, Biome
- `apps/server`: Hono API on Cloudflare Workers, Hono RPC, Better Auth (email/password), MCP endpoint with scoped tokens
- `apps/web`: React, Vite, TanStack Router/Query/Table/Form, shadcn primitives, Tailwind
- `packages/db`: Drizzle schema and migrations; Neon Postgres with pgvector, reached through Cloudflare Hyperdrive

<!-- template:start -->
## Create a project

Requires [Bun](https://bun.sh) and, for local Postgres, Docker.

```bash
bun create kyle079/bun-hono-stack my-app
```

This creates `./my-app` in the directory you run it from. The create step downloads the template, sets the root package name to `my-app`, runs `bun install`, and then runs `scripts/rename.ts`. That script replaces `bun-hono-stack` with your project name everywhere (package scope, imports, page title, Docker and database names, docs), reinstalls so the lockfile matches, runs Biome to re-sort imports, folds the result into the initial commit, and deletes itself. Names are normalised to lowercase letters, digits and hyphens.

<!-- template:end -->
## Setup

Requires [Bun](https://bun.sh) and Docker (for local Postgres). Deploys use [Wrangler](https://developers.cloudflare.com/workers/wrangler/), installed as a dev dependency.

```bash
bun install
```

Theme tokens are switched in `apps/web/src/index.css`; see [CONVENTIONS.md](CONVENTIONS.md#6-themes-and-components).

## Environment

The Worker's settings live in `apps/server/wrangler.jsonc` (Hyperdrive binding, public URLs). Secrets are set with `wrangler secret put`:

- `BETTER_AUTH_SECRET`: at least 32 random characters.
- `ALLOWED_EMAILS`: comma-separated emails allowed to create an account. Sign-up is refused for anyone else.

For local development create `apps/server/.dev.vars` (git-ignored):

```
BETTER_AUTH_SECRET=<at least 32 random characters>
BETTER_AUTH_URL=http://localhost:3000
CORS_ORIGIN=http://localhost:3001
ALLOWED_EMAILS=you@example.com
```

`wrangler dev` connects to the local Docker Postgres through the Hyperdrive `localConnectionString`. drizzle-kit reads `DATABASE_URL` from `packages/db/.env.schema` (override it in `packages/db/.env`).

## Run locally

```bash
bun run db:start     # Postgres 17 + pgvector in Docker on port 5432
bun run db:migrate   # apply the migrations in packages/db/src/migrations
bun run dev          # web on http://localhost:3001, API on http://localhost:3000
```

Other commands: `bun run check` (Biome, writes fixes), `bun run check-types`, `bun test`, `bun run build`. The full list is in [AGENTS.md](AGENTS.md).

## Production

Cloudflare Workers: one Worker serves the API (`/api/*`, `/health`) and the built web app as static assets, with client routes falling back to `index.html`. Postgres is Neon, reached through Hyperdrive.

`.github/workflows/deploy.yml` deploys on every push to `main`: tests, build, `db:migrate` against Neon, then `wrangler deploy`. It runs once the repository variable `CLOUDFLARE_ACCOUNT_ID` is set, and needs the secrets `CLOUDFLARE_API_TOKEN` and `DATABASE_URL`. First-time setup: create a Hyperdrive config for your database and put its id in `wrangler.jsonc`, set your workers.dev URL in its `vars`, and set the two Worker secrets. To deploy by hand: `bun run deploy`.

## MCP

`/api/mcp` is a Streamable HTTP MCP endpoint. Create a token on the **MCP access** page and send it as `Authorization: Bearer <token>`. A token with `read` sees only the read tools; `write` adds the tools that create, change or delete data. Tokens are stored hashed and can be revoked at any time. When you add a resource, register its tools in `apps/server/src/routes/mcp.ts` under the matching scope.

## Conventions

[CONVENTIONS.md](CONVENTIONS.md) describes the layout, naming, how to add a resource, and what Biome and CI enforce.
