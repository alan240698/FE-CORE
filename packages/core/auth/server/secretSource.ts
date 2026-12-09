import { readFileSync } from "node:fs";

// File contents by path: read once per server process (a secret change needs a restart,
// as with any env var), not on every request.
const fileCache = new Map<string, string>();

/**
 * A secret from `NAME`, or from the file named by `NAME_FILE` (Docker/Kubernetes
 * secrets are mounted as files - keeping the value out of the environment, `docker
 * inspect` and crash dumps). Setting both is a configuration error, not a guess.
 * Returns `undefined` when neither is set. Throws when the file can't be read.
 */
export function readSecret(name: string): string | undefined {
  const direct = process.env[name];
  const filePath = process.env[`${name}_FILE`];

  if (direct && filePath) {
    throw new Error(`Set either ${name} or ${name}_FILE, not both.`);
  }
  if (!filePath) return direct;

  let value = fileCache.get(filePath);
  if (value === undefined) {
    try {
      value = readFileSync(filePath, "utf8").trim();
    } catch (err) {
      throw new Error(`${name}_FILE: cannot read ${filePath}`, { cause: err });
    }
    fileCache.set(filePath, value);
  }
  return value;
}
