import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import type { Database } from "@bun-hono-stack/db";
import * as schema from "@bun-hono-stack/db/schema/auth";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { admin } from "better-auth/plugins";

import type { Bindings } from "./bindings";
import { hashPassword, verifyPassword } from "./password";

// Built per request: the database client is tied to the request's Hyperdrive
// connection, which a Worker cannot share across requests.
export function createAuth(env: Bindings, db: Database) {
	const allowedEmails = env.ALLOWED_EMAILS.split(",")
		.map((email) => email.trim().toLowerCase())
		.filter(Boolean);

	return betterAuth({
		database: drizzleAdapter(db, { provider: "pg", schema }),
		trustedOrigins: [env.CORS_ORIGIN],
		emailAndPassword: {
			enabled: true,
			password: { hash: hashPassword, verify: verifyPassword },
		},
		secret: env.BETTER_AUTH_SECRET,
		baseURL: env.BETTER_AUTH_URL,
		advanced: {
			defaultCookieAttributes: {
				sameSite: "none",
				secure: true,
				httpOnly: true,
			},
		},
		databaseHooks: {
			user: {
				create: {
					before: async (user) => {
						if (!allowedEmails.includes(user.email.toLowerCase())) {
							throw new APIError("FORBIDDEN", {
								message: "Sign-up is closed for this email.",
							});
						}
					},
				},
			},
		},
		plugins: [admin()],
	});
}

export type Auth = ReturnType<typeof createAuth>;
export type Session = Auth["$Infer"]["Session"];
