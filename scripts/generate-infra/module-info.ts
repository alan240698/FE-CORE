import { modules } from "../../modules.config";
import type { ModuleConfig, ModuleZone } from "../../modules.config";

// Facts derived from one ModuleConfig, shared by every generated file and by
// scripts/create-module.ts, so the two can never disagree.

/** Local-dev port ranges: the shell is 3000; modules count up from these per zone. */
export const DEV_PORT_BASE: Readonly<Record<ModuleZone, number>> = {
  internal: 3101,
  standalone: 4101,
};

/** The port a server listens on inside its container (every app). */
export const CONTAINER_PORT = 3000;

export const HEALTH_ROUTE = "/api/health";

/** The shell's env var holding an internal module's origin (ZONE_URL_IT_TICKET). */
export function envVarName(moduleName: string): string {
  return `ZONE_URL_${moduleName.toUpperCase().replace(/-/g, "_")}`;
}

/** Base port + the module's position among its zone's modules - stable as long as
 * entries are only appended, which create-module does. */
export function devPortFor(mod: ModuleConfig): number {
  const index = modules.filter((m) => m.zone === mod.zone).findIndex((m) => m.name === mod.name);
  if (index === -1) throw new Error(`${mod.name} is not in modules.config.ts`);
  return DEV_PORT_BASE[mod.zone] + index;
}

/** The port a module about to be added to `zone` will get (create-module). */
export function nextDevPort(zone: ModuleZone): number {
  return DEV_PORT_BASE[zone] + modules.filter((mod) => mod.zone === zone).length;
}

/** The body of the shell's `resolveOrigin()` for an internal module, as JS source text:
 * the ZONE_URL_* env var read per request (validated by the generated zoneOrigin()), with
 * a local-dev fallback refused in production. Standalone modules are never proxied. */
export function resolveOriginBody(mod: ModuleConfig): string {
  if (mod.zone === "standalone") throw new Error(`${mod.name} is standalone - not proxied`);
  const name = envVarName(mod.name);
  return `zoneOrigin("${name}", process.env.${name}, "http://localhost:${devPortFor(mod)}")`;
}

/** The Next.js basePath an internal module serves under (Multi-Zones); `null` for a
 * standalone module, which owns its domain's root. */
export function basePathFor(mod: ModuleConfig): string | null {
  return mod.zone === "internal" ? `/${mod.name}` : null;
}

/** Where the module's health route lives (under its basePath, if any). */
export function healthCheckPath(mod: ModuleConfig): string {
  return `${basePathFor(mod) ?? ""}${HEALTH_ROUTE}`;
}

/** Traefik rule: the exact prefix or below it - `/it-ticket` must not also match
 * `/it-ticketing` (the same test the shell's proxy applies). */
export function traefikRule(mod: ModuleConfig): string {
  if (mod.zone === "standalone") return `Host(\`${mod.domain}\`)`;
  const prefix = basePathFor(mod);
  return `Path(\`${prefix}\`) || PathPrefix(\`${prefix}/\`)`;
}
