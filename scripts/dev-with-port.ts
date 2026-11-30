import { spawn } from "node:child_process";

/**
 * Cross-platform equivalent of `<command> -p ${PORT:-<default>}` - a package.json
 * script can't safely use POSIX parameter-expansion syntax (`${VAR:-default}`):
 * pnpm/npm run scripts through each OS's own native shell, and Windows' cmd.exe
 * doesn't understand that syntax (0 other script in this repo uses shell-specific
 * syntax - this keeps that true, instead of becoming the first exception, see
 * audit-code-standardization-2026-11-30.md's Phase 11 cross-platform review, repo
 * archetype-intranet-new).
 *
 * Generic on purpose (NOT "next dev" specific) - confirmed empirically (2026-11-30)
 * that this exact hardcoded-port-with-no-override risk existed independently in 3
 * places: apps/shell's and apps/it-ticket's own "dev" scripts (both "next dev" - this
 * is what the first version of this script fixed), AND packages/shared's "storybook"
 * script. `next dev` happens to also read a real `process.env.PORT` itself, but
 * `storybook dev` does NOT (confirmed: running it with only a PORT env var set, no
 * `-p` flag, picked a random free port, ignoring PORT entirely) - this script doesn't
 * depend on that per-tool behavior either way, since it always resolves the real port
 * itself and passes an explicit `-p <port>` to whatever command it wraps.
 *
 * This script exists so each caller still gets a SANE DEFAULT (no collision between
 * 2 dev servers running with 0 setup - a real, previously-reproducible bug, see commit
 * history) while staying genuinely overridable: if a developer's machine already has
 * that default port taken by something else, they set a real PORT env var themselves -
 * nothing here is hardcoded in a way that requires editing this file or its callers.
 *
 * Usage: tsx ../../scripts/dev-with-port.ts <default-port> -- <command> [args...]
 * e.g.:  tsx ../../scripts/dev-with-port.ts 3101 -- next dev
 * e.g.:  tsx ../../scripts/dev-with-port.ts 6006 -- storybook dev --config-dir ui/.storybook
 */
const [defaultPort, separator, ...commandParts] = process.argv.slice(2);
if (!defaultPort || separator !== "--" || commandParts.length === 0) {
  console.error("Usage: tsx scripts/dev-with-port.ts <default-port> -- <command> [args...]");
  process.exit(1);
}

const port = process.env.PORT ?? defaultPort;
// Reject anything that isn't a plain number BEFORE it ever reaches the shell command
// string below - closes off the exact risk Node's own runtime warns about when
// `shell: true` is combined with an args array ("arguments are not escaped, only
// concatenated"), confirmed by a real DeprecationWarning seen while testing this
// script. A single pre-validated string (not spawn's separate command+args form) is
// the pattern Node's own docs recommend when `shell: true` is unavoidable - needed
// here (not avoidable) for the same reason as everywhere else in this repo that spawns
// a node_modules/.bin binary: on Windows those are `.cmd` shims, and a direct
// `spawn("next", [...])` with no shell can fail to find them at all.
if (!/^\d+$/.test(port)) {
  console.error(`Invalid port "${port}" - expected a plain number.`);
  process.exit(1);
}

const child = spawn(`${commandParts.join(" ")} -p ${port}`, { stdio: "inherit", shell: true });
child.on("exit", (code) => process.exit(code ?? 0));
