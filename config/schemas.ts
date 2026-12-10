import { z } from "zod";

/**
 * Shared validation for the root config files (environments, feature flags, modules)
 * and the scripts that read or write them. Everything a config value flows into -
 * .env files, Dockerfile ARGs, Swarm YAML, Traefik rules, generated JS, $GITHUB_ENV -
 * is plain text, so a bad value must fail here, at parse time, not at deploy time.
 * Plain zod only: this file is copied into every Docker build (see the Dockerfiles).
 */

/** Parses one config value; on failure throws ONE readable error naming the file and
 * every bad field (`source: FIELD: reason`) instead of a raw ZodError dump. */
export function parseConfig<T extends z.ZodTypeAny>(
  source: string,
  schema: T,
  value: unknown,
): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const lines = result.error.issues.map((issue) => {
    const path = issue.path.join(".");
    return `  - ${path ? `${path}: ` : ""}${issue.message}`;
  });
  throw new Error(`${source} is invalid:\n${lines.join("\n")}`);
}

// -----------------------------------------------------------------------------
// Env var names and values
// -----------------------------------------------------------------------------

/** Browser-visible (inlined into the client bundle at build time). */
export const PUBLIC_ENV_PREFIX = "NEXT_PUBLIC_";
export const FEATURE_FLAG_PREFIX = `${PUBLIC_ENV_PREFIX}FEATURE_`;
export const ENV_NAME_PATTERN = /^[A-Z][A-Z0-9_]*$/;

/** Breaks or injects into a generated file: control characters (incl. line breaks),
 * quotes, `$` (shell/compose interpolation), backtick and backslash. */
const UNSAFE_ENV_VALUE = /[\u0000-\u001f\u007f"'`$\\]/;

export type EnvValue = string | number | boolean;

export type EnvGroup = "public" | "server";

/** Checks every name/value of one env group; throws on the first problem. */
export function assertEnvRecord(
  source: string,
  group: EnvGroup,
  values: Readonly<Record<string, EnvValue>>,
): void {
  for (const [name, value] of Object.entries(values)) {
    if (!ENV_NAME_PATTERN.test(name)) {
      throw new Error(`${source}: "${name}" is not an UPPER_SNAKE_CASE env var name.`);
    }
    const isPublic = name.startsWith(PUBLIC_ENV_PREFIX);
    if (group === "public" && !isPublic) {
      throw new Error(`${source}: "${name}" must start with ${PUBLIC_ENV_PREFIX}.`);
    }
    // A NEXT_PUBLIC_ name is inlined into the browser bundle: a server value or
    // secret named like that would leak.
    if (group === "server" && isPublic) {
      throw new Error(`${source}: server-only "${name}" must not start with ${PUBLIC_ENV_PREFIX}.`);
    }
    if (UNSAFE_ENV_VALUE.test(String(value))) {
      throw new Error(`${source}: ${name} has a quote, $, backslash or control character.`);
    }
  }
}

/** Throws if any env var name appears in more than one group. */
export function assertDisjointEnvNames(
  groups: Readonly<Record<string, Readonly<Record<string, unknown>>>>,
): void {
  const owner = new Map<string, string>();
  for (const [group, values] of Object.entries(groups)) {
    for (const name of Object.keys(values)) {
      const previous = owner.get(name);
      if (previous) throw new Error(`${name} is defined in both ${previous} and ${group}.`);
      owner.set(name, group);
    }
  }
}

// -----------------------------------------------------------------------------
// Value schemas
// -----------------------------------------------------------------------------

/** Env vars are strings: booleans are spelled out. */
export const booleanString = z.enum(["true", "false"]);

/** An https API base: no credentials, query, hash or trailing slash (callers append
 * paths starting with "/"). */
export const httpsBaseUrl = z
  .string()
  .url()
  .superRefine((value, ctx) => {
    const url = new URL(value);
    const problems = [
      url.protocol !== "https:" && "must use https",
      (url.username || url.password) && "must not contain credentials",
      (url.search || url.hash) && "must not have a query or hash",
      value.endsWith("/") && "must not end with /",
    ].filter(Boolean);
    for (const message of problems)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: String(message) });
  });

/** A time zone the runtime's Intl knows (e.g. Asia/Ho_Chi_Minh). */
export const ianaTimeZone = z.string().refine((value) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}, "must be an IANA time zone, e.g. Asia/Ho_Chi_Minh");

/** Comma-separated values from `allowed`, each at most once. */
export function commaListOf(allowed: readonly [string, ...string[]]) {
  const item = z.enum(allowed);
  return z.string().superRefine((value, ctx) => {
    const items = value.split(",");
    for (const entry of items) {
      if (!item.safeParse(entry).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `"${entry}" is not one of ${allowed.join(", ")}`,
        });
      }
    }
    if (new Set(items).size !== items.length) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "lists a value twice" });
    }
  });
}

/** DNS labels only: the URL parser keeps `;` and `,` in a hostname, and `;` would end
 * a CSP directive and start an injected one. */
const SAFE_HOSTNAME = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/;

/** Space-separated origins (scheme://host[:port]) using one of `protocols` - the format
 * the CSP_*_SRC variables need (re-checked at runtime by @archetype/core/proxy). */
export function originList(protocols: readonly string[]) {
  return z.string().superRefine((value, ctx) => {
    for (const entry of value.split(" ").filter(Boolean)) {
      let url: URL | null = null;
      try {
        url = new URL(entry);
      } catch {
        url = null;
      }
      if (
        !url ||
        !protocols.includes(url.protocol) ||
        !SAFE_HOSTNAME.test(url.hostname) ||
        url.origin !== entry
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `"${entry}" is not an origin using ${protocols.join(" or ")}`,
        });
      }
    }
  });
}

/** Protocols each widenable CSP directive accepts - same as core's CSP_EXTRA_SOURCE_ENV. */
export const CSP_SOURCE_PROTOCOLS = {
  CSP_IMG_SRC: ["https:"],
  CSP_CONNECT_SRC: ["https:", "wss:"],
  CSP_FRAME_SRC: ["https:"],
} as const;

/** A secret's committed value: always empty - real values live in the secret store. */
export const unsetSecret = z.literal("", {
  errorMap: () => ({ message: "secrets are never committed - leave the value empty" }),
});

// -----------------------------------------------------------------------------
// Modules
// -----------------------------------------------------------------------------

/** Lowercase kebab-case (hrm, abi-report): becomes a URL prefix, a folder, a package,
 * a Docker service and a Traefik router name. */
export const MODULE_NAME_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** Keeps `<name>-web` and ZONE_URL_<NAME> well under DNS/label limits. */
export const MAX_MODULE_NAME_LENGTH = 40;

/** Names that collide with the shell: its own app/stack and its top-level routes. The
 * shell's route folders are also checked by generate-infra, so a new shell route can't
 * be shadowed either. */
export const RESERVED_MODULE_NAMES: readonly string[] = ["shell", "api", "auth", "login"];

export const moduleName = z
  .string()
  .max(MAX_MODULE_NAME_LENGTH)
  .regex(MODULE_NAME_PATTERN, 'must be lowercase kebab-case, e.g. "hrm" or "abi-report"')
  .refine((name) => !RESERVED_MODULE_NAMES.includes(name), "is reserved by the shell");

const MAX_HOSTNAME_LENGTH = 253;
const HOSTNAME_PATTERN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;

/** A bare lowercase hostname (dml.archetype-group.com): no scheme, port, path or dot at
 * the end - it is written into a Traefik Host() rule and https://<domain>. */
export const hostname = z
  .string()
  .max(MAX_HOSTNAME_LENGTH)
  .regex(HOSTNAME_PATTERN, "must be a bare lowercase hostname, e.g. dml.archetype-group.com");

export const ModuleSchema = z.discriminatedUnion("zone", [
  // Under the shell's domain: domain.com/<name>/*.
  z.object({ name: moduleName, zone: z.literal("internal") }).strict(),
  // Its own domain (a separate origin: own cookies, CORS, DNS, certificate).
  z.object({ name: moduleName, zone: z.literal("standalone"), domain: hostname }).strict(),
]);

export type ModuleConfig = z.infer<typeof ModuleSchema>;
export type ModuleZone = ModuleConfig["zone"];

function duplicates(values: readonly string[]): string[] {
  return values.filter((value, index) => values.indexOf(value) !== index);
}

/** Unique names (one stack file and route each) and unique domains. */
export const ModuleListSchema = z.array(ModuleSchema).superRefine((mods, ctx) => {
  for (const name of duplicates(mods.map((mod) => mod.name))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `duplicate module name "${name}"` });
  }
  const domains = mods.flatMap((mod) => (mod.zone === "standalone" ? [mod.domain] : []));
  for (const domain of duplicates(domains)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: `duplicate domain "${domain}"` });
  }
});
