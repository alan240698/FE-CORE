/**
 * Seals the access token into an encrypted cookie so Server Components can call the API
 * as the user (BFF pattern) without exposing the token. AES-256-GCM, HKDF-SHA-256 key;
 * the purpose is bound as AAD so a value can't be replayed as another cookie.
 * Format `v1.<iv>.<ciphertext>`. Comma-separated secrets rotate: first seals, all open.
 */

const SEAL_VERSION = "v1";
const IV_BYTES = 12;
const HKDF_SALT = "archetype-sealed-cookie";
const HKDF_INFO = "access-token v1";
const ADDITIONAL_DATA = "archetype:access-token";

/** Minimum secret length (`openssl rand -base64 32` gives 44). */
export const MIN_COOKIE_SECRET_LENGTH = 32;

interface SealedPayload {
  token: string;
  /** Expiry, epoch seconds. */
  exp: number;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

// btoa/atob, not Buffer: works on Node.js and Edge.
function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Throws on invalid input - every caller catches. */
function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

const keyCache = new Map<string, Promise<CryptoKey>>();

function deriveKey(secret: string): Promise<CryptoKey> {
  let key = keyCache.get(secret);
  if (!key) {
    key = crypto.subtle
      .importKey("raw", encoder.encode(secret), "HKDF", false, ["deriveKey"])
      .then((material) =>
        crypto.subtle.deriveKey(
          {
            name: "HKDF",
            hash: "SHA-256",
            salt: encoder.encode(HKDF_SALT),
            info: encoder.encode(HKDF_INFO),
          },
          material,
          { name: "AES-GCM", length: 256 },
          false,
          ["encrypt", "decrypt"],
        ),
      );
    keyCache.set(secret, key);
  }
  return key;
}

/** Splits and validates `AUTH_COOKIE_SECRET`; throws on a secret that is too short. */
export function parseCookieSecrets(value: string | undefined): string[] {
  const secrets = (value ?? "")
    .split(",")
    .map((secret) => secret.trim())
    .filter((secret) => secret.length > 0);

  const weak = secrets.find((secret) => secret.length < MIN_COOKIE_SECRET_LENGTH);
  if (weak !== undefined) {
    throw new Error(
      `AUTH_COOKIE_SECRET: every secret must be at least ${MIN_COOKIE_SECRET_LENGTH} characters.`,
    );
  }
  return secrets;
}

export async function sealToken(token: string, exp: number, secret: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const plaintext = encoder.encode(JSON.stringify({ token, exp } satisfies SealedPayload));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(ADDITIONAL_DATA) },
    await deriveKey(secret),
    plaintext,
  );
  return [SEAL_VERSION, toBase64Url(iv), toBase64Url(new Uint8Array(ciphertext))].join(".");
}

function isSealedPayload(value: unknown): value is SealedPayload {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as SealedPayload).token === "string" &&
    typeof (value as SealedPayload).exp === "number"
  );
}

/** The sealed token, or `null` if malformed, tampered, unknown secret or expired. Never throws. */
export async function openSealedToken(
  sealed: string,
  secrets: readonly string[],
  nowSeconds: number = Math.floor(Date.now() / 1000),
): Promise<string | null> {
  const [version, ivText, ciphertextText, extra] = sealed.split(".");
  if (version !== SEAL_VERSION || !ivText || !ciphertextText || extra !== undefined) return null;

  let iv: Uint8Array<ArrayBuffer>;
  let ciphertext: Uint8Array<ArrayBuffer>;
  try {
    iv = fromBase64Url(ivText);
    ciphertext = fromBase64Url(ciphertextText);
  } catch {
    return null;
  }
  if (iv.byteLength !== IV_BYTES) return null;

  for (const secret of secrets) {
    try {
      const plaintext = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv, additionalData: encoder.encode(ADDITIONAL_DATA) },
        await deriveKey(secret),
        ciphertext,
      );
      const payload: unknown = JSON.parse(decoder.decode(plaintext));
      if (!isSealedPayload(payload) || payload.exp <= nowSeconds) return null;
      return payload.token;
    } catch {
      // Wrong secret or tampered; try the next.
    }
  }
  return null;
}

/** A JWT's `exp`, unverified: only bounds the cookie lifetime; the API verifies the token. */
export function readJwtExpiry(token: string): number | null {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const claims: unknown = JSON.parse(decoder.decode(fromBase64Url(payload)));
    const exp = (claims as { exp?: unknown } | null)?.exp;
    return typeof exp === "number" && Number.isFinite(exp) ? exp : null;
  } catch {
    return null;
  }
}
