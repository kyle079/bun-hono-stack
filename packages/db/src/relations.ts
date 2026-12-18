import { defineRelations } from "drizzle-orm";

import * as auth from "./schema/auth";
import * as items from "./schema/items";
import * as mcpTokens from "./schema/mcp-tokens";

const schema = { ...auth, ...items, ...mcpTokens };

export const relations = {
	...defineRelations(schema),
	...auth.authRelations,
};
