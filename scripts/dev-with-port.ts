import { spawn } from "node:child_process";

/**
 * Cross-platform equivalent of `next dev -p ${PORT:-<default>}` - a package.json
 * script can't safely use POSIX parameter-expansion syntax (`${VAR:-default}`):
 * pnpm/npm run scripts through each OS's own native shell, and Windows' cmd.exe
 * doesn't understand that syntax (0 other script in this repo uses shell-specific
 * syntax - this keeps that true, instead of becoming the first exception, see
 * audit-code-standardization-2026-11-30.md's Phase 11 cross-platform review, repo
 * archetype-intranet-new).
 *
 * Confirmed empirically (2026-11-30): `next dev` reads the REAL `process.env.PORT`
 * (a genuine OS-level env var, e.g. `PORT=4000 pnpm run dev`) to pick its port, but
 * does NOT read a `PORT=` line from `.env.local` for this - that file is only loaded
 * later, for application code's own `process.env` access, not the CLI's own port
 * selection at boot. This script exists so each app still gets a SANE DEFAULT (no
 * collision between apps/shell and apps/<module> when running `pnpm run dev` with 0
 * setup - a real, previously-reproducible bug, see commit history) while staying
 * genuinely overridable: if a developer's machine already has that default port taken
 * by something else, they set a real PORT env var themselves - nothing here is
 * hardcoded in a way that requires editing this file or its callers.
 *
 * Usage: tsx ../../scripts/dev-with-port.ts <default-port> - the default is this one
 * app's own sane value (see apps/shell/package.json's and apps/it-ticket/package.json's
 * "dev" scripts, and scripts/create-module.ts's packageJsonTemplate() for new modules).
 */
const defaultPort = process.argv[2];
if (!defaultPort) {
  console.error("Usage: tsx scripts/dev-with-port.ts <default-port>");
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

const child = spawn(`next dev -p ${port}`, { stdio: "inherit", shell: true });
child.on("exit", (code) => process.exit(code ?? 0));
