import {
	itemInsertSchema,
	items,
	itemUpdateSchema,
} from "@bun-hono-stack/db/schema/items";
import { zValidator } from "@hono/zod-validator";
import { and, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";

import { requireSession } from "../middleware/require-session";

const idParam = z.object({ id: z.uuid() });

// Scopes a query to one of the signed-in user's items.
const ownItem = (userId: string, id: string) =>
	and(eq(items.userId, userId), eq(items.id, id));

export const itemsRoute = new Hono()
	.use(requireSession)
	.get("/", async (c) => {
		return c.json(
			await c.var.db
				.select()
				.from(items)
				.where(eq(items.userId, c.var.user.id))
				.orderBy(desc(items.createdAt)),
		);
	})
	.get("/:id", zValidator("param", idParam), async (c) => {
		const { id } = c.req.valid("param");
		const [item] = await c.var.db
			.select()
			.from(items)
			.where(ownItem(c.var.user.id, id));
		if (!item) return c.json({ error: "Not found" }, 404);
		return c.json(item, 200);
	})
	.post("/", zValidator("json", itemInsertSchema), async (c) => {
		const [item] = await c.var.db
			.insert(items)
			.values({ ...c.req.valid("json"), userId: c.var.user.id })
			.returning();
		return c.json(item, 201);
	})
	.patch(
		"/:id",
		zValidator("param", idParam),
		zValidator("json", itemUpdateSchema),
		async (c) => {
			const { id } = c.req.valid("param");
			const [item] = await c.var.db
				.update(items)
				.set(c.req.valid("json"))
				.where(ownItem(c.var.user.id, id))
				.returning();
			if (!item) return c.json({ error: "Not found" }, 404);
			return c.json(item, 200);
		},
	)
	.delete("/:id", zValidator("param", idParam), async (c) => {
		const { id } = c.req.valid("param");
		const [item] = await c.var.db
			.delete(items)
			.where(ownItem(c.var.user.id, id))
			.returning();
		if (!item) return c.json({ error: "Not found" }, 404);
		return c.json(item, 200);
	});
