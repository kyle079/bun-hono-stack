import { createDb, type Database } from "@bun-hono-stack/db";
import { createMiddleware } from "hono/factory";
import { Client } from "pg";

import { type Auth, createAuth } from "../lib/auth";
import type { Bindings } from "../lib/bindings";

export type RequestContext = {
	Bindings: Bindings;
	Variables: { db: Database; auth: Auth };
};

// One Postgres client per request, as Hyperdrive expects: Hyperdrive keeps the
// pooled connections to Neon, so connecting here is cheap.
export const withRequestContext = createMiddleware<RequestContext>(
	async (c, next) => {
		const client = new Client({
			connectionString: c.env.HYPERDRIVE.connectionString,
		});
		await client.connect();
		const db = createDb(client);
		c.set("db", db);
		c.set("auth", createAuth(c.env, db));
		try {
			await next();
		} finally {
			c.executionCtx.waitUntil(client.end());
		}
	},
);
