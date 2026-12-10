import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// scripts/create-module/port.ts -> the repo root is three levels up.
const ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

/** The app a new module copies its dependency versions from (no second hand-kept copy).
 * it-ticket: the scaffold's reference, and the app using every package a module needs. */
const REFERENCE_APP = "it-ticket";

/** Each requested dependency's version range in REFERENCE_APP; throws if it has none. */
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
