import {
	mcpTokenInsertSchema,
	mcpTokens,
} from "@bun-hono-stack/db/schema/mcp-tokens";
import { zValidator } from "@hono/zod-validator";
import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { generateMcpToken } from "../lib/mcp-token";
import { requireSession } from "../middleware/require-session";

const idParam = z.object({ id: z.uuid() });

// Managing MCP tokens needs a signed-in browser session; an MCP token cannot
// create or revoke tokens.
export const mcpTokensRoute = new Hono()
	.use(requireSession)
	.get("/", async (c) => {
		return c.json(
			await c.var.db
				.select({
					id: mcpTokens.id,
					name: mcpTokens.name,
					scopes: mcpTokens.scopes,
					lastUsedAt: mcpTokens.lastUsedAt,
					createdAt: mcpTokens.createdAt,
				})
				.from(mcpTokens)
				.where(eq(mcpTokens.userId, c.var.user.id))
				.orderBy(desc(mcpTokens.createdAt)),
		);
	})
	.post("/", zValidator("json", mcpTokenInsertSchema), async (c) => {
		const { token, tokenHash } = await generateMcpToken();
		const [created] = await c.var.db
			.insert(mcpTokens)
			.values({ ...c.req.valid("json"), userId: c.var.user.id, tokenHash })
			.returning({
				id: mcpTokens.id,
				name: mcpTokens.name,
				scopes: mcpTokens.scopes,
			});
		// The only time the token is returned.
		return c.json({ ...created, token }, 201);
	})
	.delete("/:id", zValidator("param", idParam), async (c) => {
		const { id } = c.req.valid("param");
		const [deleted] = await c.var.db
			.delete(mcpTokens)
			.where(and(eq(mcpTokens.userId, c.var.user.id), eq(mcpTokens.id, id)))
			.returning({ id: mcpTokens.id });
		if (!deleted) return c.json({ error: "Not found" }, 404);
		return c.json(deleted, 200);
	});
