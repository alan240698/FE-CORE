import "server-only";
import type { z } from "zod";
import { getRequestAccessToken } from "../auth/server/requestAccessToken";
import { apiBaseUrl } from "./apiBaseUrl";

/** A slow backend must not hold the whole page render. */
export const SERVER_FETCH_TIMEOUT_MS = 8_000;

/**
 * `"user"`: Bearer token from the sealed cookie; no session returns `fallback` at once.
 * `"anonymous"`: no credentials, no cookie reads.
 */
export const SERVER_FETCH_AUTH_MODES = ["user", "anonymous"] as const;
export type ServerFetchAuth = (typeof SERVER_FETCH_AUTH_MODES)[number];

export interface ServerFetchOptions<T> {
  /** Required: every API response is validated. */
  schema: z.ZodType<T>;
  /** Returned on any failure; the client-side hook takes over. */
  fallback: T;
  /** Defaults to `"user"`. */
  auth?: ServerFetchAuth;
  timeoutMs?: number;
}

/**
 * `path` on the API origin, or `null` if it would leave it. Refuses `//evil.com`,
 * `/\evil.com`, `@evil.com/x` (concatenation makes `evil.com` the host) and full URLs.
 */
export function resolveApiUrl(path: string): URL | null {
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return null;

  const base = new URL(apiBaseUrl);
  let url: URL;
  try {
    url = new URL(`${base.pathname.replace(/\/$/, "")}${path}`, base);
  } catch {
    return null;
  }
  return url.origin === base.origin ? url : null;
}

/**
 * GET from a Server Component. Never throws: any failure returns `fallback`.
 * The token stays in core, goes only to the API origin, and redirects are refused so it
 * can't be forwarded. `no-store`: responses are per user.
 */
export async function serverFetch<T>(
  path: string,
  { schema, fallback, auth = "user", timeoutMs = SERVER_FETCH_TIMEOUT_MS }: ServerFetchOptions<T>,
): Promise<T> {
  const url = resolveApiUrl(path);
  if (!url) {
    console.error(`serverFetch(${path}) rejected: not a path on the API origin.`);
    return fallback;
  }

  try {
    const headers = new Headers({ accept: "application/json" });
    if (auth === "user") {
      const token = await getRequestAccessToken();
      if (!token) return fallback;
      headers.set("authorization", `Bearer ${token}`);
    }

    const response = await fetch(url, {
      headers,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) return fallback;

    const parsed = schema.safeParse(await response.json());
    if (!parsed.success) {
      console.error(`serverFetch(${path}) response failed validation:`, parsed.error);
      return fallback;
    }
    return parsed.data;
  } catch (err) {
    console.error(`serverFetch(${path}) failed:`, err);
    return fallback;
  }
}
