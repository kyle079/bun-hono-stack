/// <reference types="@cloudflare/workers-types" />

// Worker bindings declared in wrangler.jsonc (vars, secrets and Hyperdrive).
export type Bindings = {
	HYPERDRIVE: Hyperdrive;
	BETTER_AUTH_SECRET: string;
	BETTER_AUTH_URL: string;
	CORS_ORIGIN: string;
	// Comma-separated emails allowed to sign up. Everyone else is refused.
	ALLOWED_EMAILS: string;
};
