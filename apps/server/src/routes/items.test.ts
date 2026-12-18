import { beforeEach, expect, mock, test } from "bun:test";
import { Hono } from "hono";

import type { RequestContext } from "../middleware/with-request-context";
import { itemsRoute } from "./items";

const getSession = mock(async (): Promise<unknown> => null);

// Stands in for withRequestContext: a fake auth and an empty db.
const app = new Hono<RequestContext>()
	.use(async (c, next) => {
		c.set("auth", {
			api: { getSession },
		} as unknown as RequestContext["Variables"]["auth"]);
		c.set("db", {} as RequestContext["Variables"]["db"]);
		await next();
	})
	.route("/", itemsRoute);

const signedIn = { user: { id: "user-1" }, session: { id: "session-1" } };
const jsonBody = (body: unknown) => ({
	method: "POST",
	headers: { "Content-Type": "application/json" },
	body: JSON.stringify(body),
});

beforeEach(() => {
	getSession.mockReset();
});

test("returns 401 without a session", async () => {
	getSession.mockResolvedValue(null);
	const res = await app.request("/");
	expect(res.status).toBe(401);
});

test("returns 400 for an invalid create body", async () => {
	getSession.mockResolvedValue(signedIn);
	const res = await app.request("/", jsonBody({ name: "" }));
	expect(res.status).toBe(400);
});

test("returns 400 for a non-uuid id", async () => {
	getSession.mockResolvedValue(signedIn);
	const res = await app.request("/not-a-uuid");
	expect(res.status).toBe(400);
});
