import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-orm/zod";
import { z } from "zod";

import { user } from "./auth";

// What a token may do over MCP. `read` exposes the read tools; `write`
// exposes the tools that create, change or delete data.
export const mcpScopes = ["read", "write"] as const;

// Personal access tokens for the MCP endpoint. Only a SHA-256 hash of the
// token is stored; the token itself is shown once, when it is created.
export const mcpTokens = pgTable(
	"mcp_tokens",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		name: text("name").notNull(),
		tokenHash: text("token_hash").notNull().unique(),
		scopes: text("scopes", { enum: mcpScopes }).array().notNull(),
		lastUsedAt: timestamp("last_used_at"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [index("mcp_tokens_user_id_idx").on(table.userId)],
);

export type McpToken = typeof mcpTokens.$inferSelect;

export const mcpTokenSelectSchema = createSelectSchema(mcpTokens);

export const mcpTokenInsertSchema = createInsertSchema(mcpTokens, {
	name: (schema) => schema.min(1, "Name is required").max(100),
	scopes: () => z.array(z.enum(mcpScopes)).min(1, "Pick at least one scope"),
}).pick({ name: true, scopes: true });
