import { ModuleListSchema, parseConfig } from "./config/schemas";
import type { ModuleConfig } from "./config/schemas";

export type { ModuleConfig, ModuleZone } from "./config/schemas";

/**
 * Single source of truth for which business modules exist and how each is routed
 * (validation rules: config/schemas.ts):
 *
 * - "internal": under the shell's domain, domain.com/<name>/* (same origin).
 * - "standalone": its own domain (a separate origin: own cookies, CORS, DNS, cert).
 *
 * Every module gets its own Swarm service either way; the zone only decides the routing
 * that scripts/generate-infra.ts writes (Traefik rule, shell zone route, basePath).
 * scripts/create-module.ts adds entries above the anchor comment.
 */
export const modules: ModuleConfig[] = parseConfig("modules.config.ts", ModuleListSchema, [
  { name: "it-ticket", zone: "internal" },
  // Add new modules here as they're migrated - e.g.:
  // { name: "hrm", zone: "internal" },
  // { name: "dml", zone: "standalone", domain: "dml.archetype-group.com" },
]);
