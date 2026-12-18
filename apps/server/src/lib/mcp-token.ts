const PREFIX = "kg_mcp_";

const toHex = (bytes: ArrayBuffer) =>
	Array.from(new Uint8Array(bytes), (b) =>
		b.toString(16).padStart(2, "0"),
	).join("");

export async function hashMcpToken(token: string) {
	return toHex(
		await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)),
	);
}

// A new random token and the hash to store for it.
export async function generateMcpToken() {
	const random = crypto.getRandomValues(new Uint8Array(32));
	const token =
		PREFIX +
		btoa(String.fromCharCode(...random))
			.replaceAll("+", "-")
			.replaceAll("/", "_")
			.replaceAll("=", "");
	return { token, tokenHash: await hashMcpToken(token) };
}
