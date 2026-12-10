import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const SHELL_APP = "shell";

/** The shell's top-level URL segments: folders under app/ (route groups like (auth)
 * looked into, private _folders and @slots skipped) and files under public/. */
export function shellTopLevelSegments(root: string): Set<string> {
  const segments = new Set<string>();
  const collect = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      if (/^\(.+\)$/.test(entry.name)) collect(join(dir, entry.name));
      else if (!/^[_@]/.test(entry.name)) segments.add(entry.name);
    }
  };
  collect(join(root, `apps/${SHELL_APP}/app`));
  const publicDir = join(root, `apps/${SHELL_APP}/public`);
  if (existsSync(publicDir)) for (const name of readdirSync(publicDir)) segments.add(name);
  return segments;
}
