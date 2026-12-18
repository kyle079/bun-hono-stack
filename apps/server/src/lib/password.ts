// PBKDF2 through Web Crypto instead of Better Auth's default scrypt, which is
// computed in JavaScript and exceeds the Workers free plan CPU limit.
const ITERATIONS = 100_000;
const encoder = new TextEncoder();

const toHex = (bytes: Uint8Array) =>
	Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex: string) =>
	Uint8Array.from(hex.match(/.{2}/g) ?? [], (b) => Number.parseInt(b, 16));

async function derive(
	password: string,
	salt: Uint8Array<ArrayBuffer>,
	iterations: number,
) {
	const key = await crypto.subtle.importKey(
		"raw",
		encoder.encode(password),
		"PBKDF2",
		false,
		["deriveBits"],
	);
	const bits = await crypto.subtle.deriveBits(
		{ name: "PBKDF2", hash: "SHA-256", salt, iterations },
		key,
		256,
	);
	return new Uint8Array(bits);
}

export async function hashPassword(password: string) {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const hash = await derive(password, salt, ITERATIONS);
	return `pbkdf2:${ITERATIONS}:${toHex(salt)}:${toHex(hash)}`;
}

export async function verifyPassword({
	hash,
	password,
}: {
	hash: string;
	password: string;
}) {
	const [scheme, iterations, salt, expected] = hash.split(":");
	if (scheme !== "pbkdf2" || !iterations || !salt || !expected) return false;
	const actual = toHex(
		await derive(password, fromHex(salt), Number(iterations)),
	);
	if (actual.length !== expected.length) return false;
	let diff = 0;
	for (let i = 0; i < actual.length; i++) {
		diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
	}
	return diff === 0;
}
