import { createFileRoute } from "@tanstack/react-router";

import { McpTokensPage } from "@/features/mcp-tokens/mcp-tokens-page";
import { mcpTokensQueryOptions } from "@/features/mcp-tokens/queries";

export const Route = createFileRoute("/_auth/mcp-tokens")({
	staticData: { title: "MCP access" },
	loader: ({ context }) =>
		context.queryClient.ensureQueryData(mcpTokensQueryOptions),
	component: McpTokensPage,
});
