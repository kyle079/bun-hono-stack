import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";

import type { Bindings } from "./lib/bindings";
import { withRequestContext } from "./middleware/with-request-context";
import { itemsRoute } from "./routes/items";
import { mcpRoute } from "./routes/mcp";
import { mcpTokensRoute } from "./routes/mcp-tokens";

// Runs as a Cloudflare Worker. Static assets (the built web app) are served by
// the Workers assets binding configured in wrangler.jsonc; only /api/* and
// /health reach this app.
const app = new Hono<{ Bindings: Bindings }>()
	.use(logger())
	.use("/*", (c, next) =>
		cors({
			origin: c.env.CORS_ORIGIN,
			allowMethods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
			allowHeaders: ["Content-Type", "Authorization", "Mcp-Protocol-Version"],
			credentials: true,
		})(c, next),
	)
	.get("/health", (c) => c.text("OK"))
	.use("/api/*", withRequestContext)
	.on(["POST", "GET"], "/api/auth/*", (c) => c.var.auth.handler(c.req.raw))
	.route("/api/items", itemsRoute)
	.route("/api/mcp-tokens", mcpTokensRoute)
	.route("/api/mcp", mcpRoute)
	.all("/api/*", (c) => c.json({ error: "Not found" }, 404));

export type AppType = typeof app;

export default app;
