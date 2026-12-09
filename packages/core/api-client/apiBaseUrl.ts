import { z } from "zod";

const ALLOWED_PROTOCOLS: ReadonlySet<string> = new Set(["http:", "https:"]);

/**
 * Validated NEXT_PUBLIC_API_BASE_URL (core can't import an app's env.ts), so a bad value
 * fails at startup. http(s) only: `.url()` alone accepts `javascript:`/`data:` too.
 */
export const apiBaseUrl = z
  .string()
  .url()
  .refine((value) => ALLOWED_PROTOCOLS.has(new URL(value).protocol), {
    message: "NEXT_PUBLIC_API_BASE_URL must be an http(s) URL",
  })
  .parse(process.env.NEXT_PUBLIC_API_BASE_URL);
