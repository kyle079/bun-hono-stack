import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-orm/zod";

import { user } from "./auth";

export const itemStatuses = ["draft", "active", "archived"] as const;

// Every row belongs to one user; routes always filter by the signed-in user.
export const items = pgTable(
	"items",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		name: text("name").notNull(),
		notes: text("notes"),
		status: text("status", { enum: itemStatuses }).notNull().default("draft"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [index("items_user_id_idx").on(table.userId)],
);

export type Item = typeof items.$inferSelect;

export const itemSelectSchema = createSelectSchema(items);

export const itemInsertSchema = createInsertSchema(items, {
	name: (schema) => schema.min(1, "Name is required").max(200),
}).omit({ id: true, userId: true, createdAt: true, updatedAt: true });

export const itemUpdateSchema = itemInsertSchema.partial();
