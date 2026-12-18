import { drizzle } from "drizzle-orm/node-postgres";
import type { Client } from "pg";

import { relations } from "./relations";

export function createDb(client: Client) {
	return drizzle({ client, relations });
}

export type Database = ReturnType<typeof createDb>;
