import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { modules } from "../../modules.config";

// This file is scripts/create-module/port.ts - the repo root is 3 "dirname"s up from
// here (port.ts -> create-module/ -> scripts/ -> root), one more than
// ../../create-module.ts needs (that file sits directly in scripts/).
const ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/** Each zone's own port range, counted from modules.config.ts - the SAME source
 * generate-infra.ts's devPortFor() reads - NOT a directory count under apps/ (what this
 * used to do). That silently disagreed with devPortFor() the moment an "internal" and a
 * "standalone" module were interleaved: devPortFor() only counts "internal" zone
 * modules, so e.g. scaffolding order [it-ticket(internal), dml(standalone),
 * hrm(internal)] made this function return 3103 (3 directories) for hrm's own "dev"
 * script, while devPortFor() computed 3102 (hrm is the 2nd internal module) for the
 * shell proxy's fallback origin - a real port mismatch (confirmed by walking through
 * both formulas by hand, 2026-12-01), not just a theoretical one. Giving "standalone"
 * modules their own base (4101) removes the possibility of collision entirely, instead
 * of relying on that interleaving never happening - a "standalone" module never needs
 * to agree with any shell-proxy fallback (it owns its own domain, see
 * modules.config.ts), so any unique-per-zone scheme is enough for it. Reads
 * modules.config.ts BEFORE this module's own entry is appended to it (that happens
 * later, in ../create-module.ts's main()) - so "existing" here really does mean "every
 * OTHER module already in that zone", matching what devPortFor() will compute for this
 * module once generate-infra.ts runs against the updated file. */
export function nextDevPort(zone: "internal" | "standalone"): number {
  const base = zone === "internal" ? 3101 : 4101;
  const existing = modules.filter((mod) => mod.zone === zone).length;
  return base + existing;
}

/** The real app every scaffolded module's 3rd-party dependency VERSIONS are read from,
 * instead of this script keeping its own hand-copied literal - this used to write
 * "next": "16.4.6", "react": "19.3.0", "tailwindcss": "4.3.3"... as string literals
 * duplicated here, with nothing to catch them silently going stale the next time those
 * versions are bumped in the real apps (confirmed these 2 copies already existed with
 * 0 drift-check between them, 2026-12-01 - the exact same "hand-copied SSOT" pattern
 * already fixed once for env values, see environments.config.ts's own doc comment).
 * apps/it-ticket, not apps/shell - already this scaffold's reference implementation for
 * structure (see templates/docs.ts) and the only one that depends on every package a
 * new module needs (apps/shell has no "@playwright/test" - it has no e2e/ suite). */
const REFERENCE_APP = "it-ticket";

/** Reads REFERENCE_APP's own package.json and returns the exact version string each
 * requested dependency name currently resolves to there - the single real source of
 * truth for what a new module scaffolds with, instead of a 2nd hand-maintained copy.
 * Throws loudly (never silently writing "undefined" into the scaffolded package.json)
 * if a requested name isn't actually one of REFERENCE_APP's own dependencies. */
export function referenceDeps(names: string[]): Record<string, string> {
  const pkgPath = join(ROOT, "apps", REFERENCE_APP, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const all = { ...pkg.dependencies, ...pkg.devDependencies };

  const result: Record<string, string> = {};
  for (const name of names) {
    const version = all[name];
    if (!version) {
      throw new Error(
        `create-module: apps/${REFERENCE_APP}/package.json has no "${name}" dependency - ` +
          `update referenceDeps()'s call site in templates/config.ts's packageJsonTemplate(), ` +
          `or check that apps/${REFERENCE_APP} still depends on it.`,
      );
    }
    result[name] = version;
  }
  return result;
}
