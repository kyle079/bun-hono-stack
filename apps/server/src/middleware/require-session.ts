import { createMiddleware } from "hono/factory";

import type { Session } from "../lib/auth";
import type { RequestContext } from "./with-request-context";

export type SessionVariables = RequestContext["Variables"] & {
	user: Session["user"];
	session: Session["session"];
};

export const requireSession = createMiddleware<{
	Bindings: RequestContext["Bindings"];
	Variables: SessionVariables;
}>(async (c, next) => {
	const current = await c.var.auth.api.getSession({
		headers: c.req.raw.headers,
	});
	if (!current) {
		return c.json({ error: "Unauthorized" }, 401);
	}
	c.set("user", current.user);
	c.set("session", current.session);
	await next();
});
