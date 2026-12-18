import {
	queryOptions,
	useMutation,
	useQueryClient,
} from "@tanstack/react-query";
import type { InferRequestType, InferResponseType } from "hono/client";

import { api } from "@/lib/api";

export type McpTokenRow = InferResponseType<
	(typeof api.api)["mcp-tokens"]["$get"],
	200
>[number];
export type CreateMcpTokenInput = InferRequestType<
	(typeof api.api)["mcp-tokens"]["$post"]
>["json"];

export const mcpTokensQueryOptions = queryOptions({
	queryKey: ["mcp-tokens"],
	queryFn: async () => {
		const res = await api.api["mcp-tokens"].$get();
		if (!res.ok) throw new Error("Failed to load MCP tokens");
		return res.json();
	},
});

export function useCreateMcpToken() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (json: CreateMcpTokenInput) => {
			const res = await api.api["mcp-tokens"].$post({ json });
			if (!res.ok) throw new Error("Failed to create MCP token");
			return res.json();
		},
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: mcpTokensQueryOptions.queryKey,
			}),
	});
}

export function useRevokeMcpToken() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (id: string) => {
			const res = await api.api["mcp-tokens"][":id"].$delete({ param: { id } });
			if (!res.ok) throw new Error("Failed to revoke MCP token");
			return res.json();
		},
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: mcpTokensQueryOptions.queryKey,
			}),
	});
}
