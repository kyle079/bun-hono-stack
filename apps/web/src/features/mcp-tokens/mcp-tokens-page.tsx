import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { serverUrl } from "@/lib/api";

import { McpTokenForm } from "./mcp-token-form";
import {
	mcpTokensQueryOptions,
	useCreateMcpToken,
	useRevokeMcpToken,
} from "./queries";

const formatDate = (value: string | null) =>
	value ? new Date(value).toLocaleString() : "Never";

export function McpTokensPage() {
	const { data: tokens } = useSuspenseQuery(mcpTokensQueryOptions);
	const createToken = useCreateMcpToken();
	const revokeToken = useRevokeMcpToken();
	const [newToken, setNewToken] = useState<string | null>(null);
	const endpoint = `${serverUrl}/api/mcp`;

	return (
		<div className="container mx-auto grid max-w-4xl gap-6 px-4 py-6">
			<Card>
				<CardHeader>
					<CardTitle>Connect an MCP client</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3 text-sm">
					<p>
						Add this URL as a remote MCP server (Streamable HTTP) and send a
						token below as <code>Authorization: Bearer &lt;token&gt;</code>.
					</p>
					<Input readOnly value={endpoint} onFocus={(e) => e.target.select()} />
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>New token</CardTitle>
				</CardHeader>
				<CardContent className="space-y-4">
					{newToken ? (
						<div className="border-primary space-y-2 border p-3 text-sm">
							<p className="font-medium">
								Copy this token now. It will not be shown again.
							</p>
							<Input
								readOnly
								value={newToken}
								onFocus={(e) => e.target.select()}
							/>
							<Button
								size="sm"
								variant="outline"
								onClick={() => {
									navigator.clipboard.writeText(newToken);
									toast.success("Copied");
								}}
							>
								Copy
							</Button>
						</div>
					) : null}
					<McpTokenForm
						onSubmit={async (json) => {
							try {
								const created = await createToken.mutateAsync(json);
								setNewToken(created.token);
							} catch (error) {
								toast.error(
									error instanceof Error ? error.message : "Request failed",
								);
							}
						}}
					/>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle>Tokens</CardTitle>
				</CardHeader>
				<CardContent>
					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Name</TableHead>
								<TableHead>Access</TableHead>
								<TableHead>Last used</TableHead>
								<TableHead />
							</TableRow>
						</TableHeader>
						<TableBody>
							{tokens.map((token) => (
								<TableRow key={token.id}>
									<TableCell>{token.name}</TableCell>
									<TableCell>{token.scopes.join(", ")}</TableCell>
									<TableCell>{formatDate(token.lastUsedAt)}</TableCell>
									<TableCell className="text-right">
										<Button
											variant="destructive"
											size="sm"
											onClick={() => revokeToken.mutate(token.id)}
										>
											Revoke
										</Button>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>
		</div>
	);
}
