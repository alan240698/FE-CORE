import { spawn } from "node:child_process";

/**
 * Cross-platform equivalent of `<command> -p ${PORT:-<default>}` - a package.json
 * script can't safely use POSIX parameter-expansion syntax (`${VAR:-default}`):
 * pnpm/npm run scripts through each OS's own native shell, and Windows' cmd.exe
 * doesn't understand that syntax (no script in this repo uses shell-specific syntax).
 *
 * Generic on purpose (NOT "next dev" specific): the apps' "dev" scripts and
 * packages/shared's "storybook" script all use it. `next dev` reads `process.env.PORT`
 * itself, `storybook dev` does NOT - this script doesn't depend on that per-tool
 * behavior, since it always resolves the port itself and passes an explicit
 * `-p <port>` to whatever command it wraps.
 *
 * Each caller gets a SANE DEFAULT (no collision between 2 dev servers with 0 setup)
 * while staying genuinely overridable: if a developer's machine already has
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
// A child killed by a signal has no exit code - report it as a failure, never as 0.
child.on("exit", (code, signal) => process.exit(code ?? (signal ? 1 : 0)));
