import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

// Public surface: named exports only.

type ClientSchema = Record<`NEXT_PUBLIC_${string}`, z.ZodTypeAny>;

/**
 * Validates an app's NEXT_PUBLIC_* variables at build time (fail fast, not in production).
 *
 * `runtimeEnv` must spell out every `process.env.NEXT_PUBLIC_X` read literally: Next.js
 * inlines only static reads into the client bundle, so a dynamic `process.env[key]` is
 * `undefined` in the browser (t3-env's documented requirement). The mapped type makes a
 * missing key a compile error. Empty strings count as unset.
 */
export function createArchetypeEnv<TClient extends ClientSchema>(
  client: TClient,
  runtimeEnv: { [K in keyof TClient]: string | undefined },
) {
  return createEnv({
    // t3-env's own branded key type can't be expressed through this generic.
    client: client as never,
    experimental__runtimeEnv: runtimeEnv,
    emptyStringAsUndefined: true,
    // Re-typed from the schema: `client: never` above erases t3-env's own inference, and
    // the runtime value IS this shape (t3-env validated it against `client`).
  }) as unknown as Readonly<z.infer<z.ZodObject<TClient>>>;
}

/** An absolute http(s) URL - `z.string().url()` alone also accepts `javascript:` etc. */
export const httpUrlSchema = z
  .string()
  .url()
  .refine((value) => ["http:", "https:"].includes(new URL(value).protocol), {
    message: "Must be an http(s) URL",
  });

/** Variables every app needs; apps extend it with their own. */
export const baseClientEnvSchema = {
  NEXT_PUBLIC_API_BASE_URL: httpUrlSchema,
};
