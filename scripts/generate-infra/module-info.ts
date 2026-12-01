import { modules } from "../../modules.config";
import type { ModuleConfig } from "../../modules.config";

// Derived facts about a single ModuleConfig (port, origin, basePath, health path) -
// shared by every file under ./templates/. See ../generate-infra.ts's own doc comment
// for the scaffold's overall design.

function envVarName(moduleName: string): string {
  return `ZONE_URL_${moduleName.toUpperCase().replace(/-/g, "_")}`;
}

/** Each "internal" module's own local-dev port - 3101 + its position among "internal"
 * zone modules (it-ticket, the only one today, is index 0 -> 3101). The SAME scheme
 * scripts/create-module/port.ts's nextDevPort() uses when scaffolding a brand new module -
 * BOTH now count "internal" zone modules in modules.config.ts itself (fixed
 * 2026-12-01: nextDevPort() used to count apps/ directories instead, which silently
 * disagreed with this formula the moment an "internal" and a "standalone" module were
 * interleaved - see nextDevPort()'s own doc comment for the concrete mismatch this
 * caused). Kept as ONE shared formula (same counting basis in both places) so a 2nd
 * internal module's own "dev" script and shell's fallback for THAT module never drift
 * apart - confirmed this WOULD have silently drifted: the module doc comment below
 * used to hardcode "3101" for every module regardless of name, which only ever worked
 * because exactly 1 internal module has ever existed. "standalone" modules don't need
 * this (never proxied through shell locally the same way - they own their own domain). */
export function devPortFor(mod: ModuleConfig): number {
  const internalModules = modules.filter((m) => m.zone === "internal");
  const index = internalModules.findIndex((m) => m.name === mod.name);
  return 3101 + index;
}

/** The body of the `resolveOrigin()` function apps/shell/proxy.ts calls for this
 * module, as literal JS source text (NOT evaluated here - see
 * ./templates/zone-routes.ts's generateZoneRoutes()). */
export function resolveOriginBody(mod: ModuleConfig): string {
  if (mod.zone === "standalone") {
    // A fixed domain - genuinely safe to bake at build time, unlike the internal case
    // below (no env var involved), but written as a function for the same uniform
    // shape apps/shell/proxy.ts expects for every module regardless of zone.
    return `"https://${mod.domain}"`;
  }
  // Internal module: destination origin comes from an env var READ AT REQUEST TIME
  // (points at wherever that module's container actually runs - differs between
  // dev/staging/prod and even between a bare-VM PM2 setup and a real Swarm service),
  // falling back to a sane local-dev default so `pnpm run dev` works without extra
  // setup. Deliberately a function, not a value - see ../generate-infra.ts's module doc
  // comment point 1 for why evaluating this once at build time would be a real bug.
  return `process.env.${envVarName(mod.name)} ?? "http://localhost:${devPortFor(mod)}"`;
}

/** The Next.js `basePath` an "internal" module must serve itself under - `null` for
 * "standalone" modules, which own the root of their own domain instead. */
export function basePathFor(mod: ModuleConfig): string | null {
  return mod.zone === "internal" ? `/${mod.name}` : null;
}

/** Where /api/health actually lives for this module - under its basePath for
 * "internal" modules, at the root for "standalone" modules. Swarm's healthcheck hits
 * the container directly on its own port, so it must know the real path. */
export function healthCheckPath(mod: ModuleConfig): string {
  const basePath = basePathFor(mod);
  return basePath ? `${basePath}/api/health` : "/api/health";
}
