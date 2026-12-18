import {
	itemInsertSchema,
	items,
	itemUpdateSchema,
} from "@bun-hono-stack/db/schema/items";
import { type McpToken, mcpTokens } from "@bun-hono-stack/db/schema/mcp-tokens";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { createMiddleware } from "hono/factory";
import { z } from "zod";

import { hashMcpToken } from "../lib/mcp-token";
import type { RequestContext } from "../middleware/with-request-context";

type McpVariables = RequestContext["Variables"] & {
	mcpToken: Pick<McpToken, "id" | "userId" | "scopes">;
};

// Authenticates `Authorization: Bearer <MCP token>` against the stored hashes.
const requireMcpToken = createMiddleware<{
	Bindings: RequestContext["Bindings"];
	Variables: McpVariables;
}>(async (c, next) => {
	const header = c.req.header("Authorization") ?? "";
	const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
	const [found] = token
		? await c.var.db
				.select({
					id: mcpTokens.id,
					userId: mcpTokens.userId,
					scopes: mcpTokens.scopes,
				})
				.from(mcpTokens)
				.where(eq(mcpTokens.tokenHash, await hashMcpToken(token)))
		: [];
	if (!found) {
		c.header("WWW-Authenticate", 'Bearer realm="mcp"');
		return c.json({ error: "Invalid or missing MCP token" }, 401);
	}
	c.set("mcpToken", found);
	await c.var.db
		.update(mcpTokens)
		.set({ lastUsedAt: new Date() })
		.where(eq(mcpTokens.id, found.id));
	await next();
});

const asText = (value: unknown) => ({
	content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }],
});

// Builds an MCP server for one request. Tools are registered only for the
// token's scopes, so a read-only token never sees the write tools.
function createMcpServer(
	db: RequestContext["Variables"]["db"],
	token: McpVariables["mcpToken"],
) {
	const server = new McpServer({ name: "knowledge-graph", version: "0.1.0" });
	const userId = token.userId;
	const ownItem = (id: string) =>
		and(eq(items.userId, userId), eq(items.id, id));

	if (token.scopes.includes("read")) {
		server.registerTool(
			"list_items",
			{
				description: "List your items, newest first.",
				annotations: { readOnlyHint: true },
			},
			async () =>
				asText(
					await db
						.select()
						.from(items)
						.where(eq(items.userId, userId))
						.orderBy(desc(items.createdAt)),
				),
		);
		server.registerTool(
			"get_item",
			{
				description: "Get one item by id.",
				inputSchema: { id: z.uuid() },
				annotations: { readOnlyHint: true },
			},
			async ({ id }) => {
				const [item] = await db.select().from(items).where(ownItem(id));
				return item ? asText(item) : { ...asText("Not found"), isError: true };
			},
		);
	}

	if (token.scopes.includes("write")) {
		server.registerTool(
			"create_item",
			{
				description: "Create an item.",
				inputSchema: itemInsertSchema.shape,
			},
			async (input) => {
				const [item] = await db
					.insert(items)
					.values({ ...itemInsertSchema.parse(input), userId })
					.returning();
				return asText(item);
			},
		);
		server.registerTool(
			"update_item",
			{
				description: "Change fields on an item.",
				inputSchema: { id: z.uuid(), ...itemUpdateSchema.shape },
			},
			async ({ id, ...input }) => {
				const [item] = await db
					.update(items)
					.set(itemUpdateSchema.parse(input))
					.where(ownItem(id))
					.returning();
				return item ? asText(item) : { ...asText("Not found"), isError: true };
			},
		);
		server.registerTool(
			"delete_item",
			{
				description: "Delete an item.",
				inputSchema: { id: z.uuid() },
				annotations: { destructiveHint: true },
			},
			async ({ id }) => {
				const [item] = await db.delete(items).where(ownItem(id)).returning();
				return item ? asText(item) : { ...asText("Not found"), isError: true };
			},
		);
	}

	return server;
}

// Streamable HTTP MCP endpoint, stateless: each request gets its own server.
export const mcpRoute = new Hono().use(requireMcpToken).all("/", async (c) => {
	const server = createMcpServer(c.var.db, c.var.mcpToken);
	const transport = new WebStandardStreamableHTTPServerTransport({
		sessionIdGenerator: undefined,
		enableJsonResponse: true,
	});
	await server.connect(transport);
	return transport.handleRequest(c.req.raw);
});
