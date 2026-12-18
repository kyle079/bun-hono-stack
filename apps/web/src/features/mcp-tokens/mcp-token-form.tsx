import {
	mcpScopes,
	mcpTokenInsertSchema,
} from "@bun-hono-stack/db/schema/mcp-tokens";
import { useForm } from "@tanstack/react-form";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type McpTokenFormValues = z.input<typeof mcpTokenInsertSchema>;

const scopeHelp = {
	read: "List and read your data",
	write: "Create, change and delete your data",
} satisfies Record<(typeof mcpScopes)[number], string>;

export function McpTokenForm({
	onSubmit,
}: {
	onSubmit: (values: z.output<typeof mcpTokenInsertSchema>) => Promise<unknown>;
}) {
	const form = useForm({
		defaultValues: { name: "", scopes: ["read"] } as McpTokenFormValues,
		validators: { onSubmit: mcpTokenInsertSchema },
		onSubmit: async ({ value }) => {
			await onSubmit(mcpTokenInsertSchema.parse(value));
			form.reset();
		},
	});

	return (
		<form
			className="space-y-4"
			onSubmit={(e) => {
				e.preventDefault();
				e.stopPropagation();
				form.handleSubmit();
			}}
		>
			<form.Field name="name">
				{(field) => (
					<div className="space-y-2">
						<Label htmlFor={field.name}>Name</Label>
						<Input
							id={field.name}
							placeholder="Claude on my laptop"
							value={field.state.value}
							onBlur={field.handleBlur}
							onChange={(e) => field.handleChange(e.target.value)}
						/>
						{field.state.meta.errors.map((error) => (
							<p key={error?.message} className="text-destructive text-sm">
								{error?.message}
							</p>
						))}
					</div>
				)}
			</form.Field>

			<form.Field name="scopes">
				{(field) => (
					<fieldset className="space-y-2">
						<legend className="text-sm font-medium">Access</legend>
						{mcpScopes.map((scope) => (
							<label key={scope} className="flex items-start gap-2 text-sm">
								<input
									type="checkbox"
									className="mt-0.5"
									checked={field.state.value.includes(scope)}
									onChange={(e) =>
										field.handleChange(
											e.target.checked
												? [...field.state.value, scope]
												: field.state.value.filter((s) => s !== scope),
										)
									}
								/>
								<span>
									<span className="font-medium">{scope}</span>
									<span className="text-muted-foreground">
										{" "}
										{scopeHelp[scope]}
									</span>
								</span>
							</label>
						))}
						{field.state.meta.errors.map((error) => (
							<p key={error?.message} className="text-destructive text-sm">
								{error?.message}
							</p>
						))}
					</fieldset>
				)}
			</form.Field>

			<form.Subscribe selector={(state) => state.isSubmitting}>
				{(isSubmitting) => (
					<Button type="submit" disabled={isSubmitting}>
						Create token
					</Button>
				)}
			</form.Subscribe>
		</form>
	);
}
