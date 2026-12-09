import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, expect, afterEach, vi } from "vitest";
import { readSecret } from "./secretSource";

afterEach(() => {
  vi.unstubAllEnvs();
});

function secretFile(content: string): string {
  const path = join(mkdtempSync(join(tmpdir(), "secret-")), "value");
  writeFileSync(path, content);
  return path;
}

describe("readSecret", () => {
  it("reads the variable itself", () => {
    vi.stubEnv("DEMO_SECRET", "from-env");
    expect(readSecret("DEMO_SECRET")).toBe("from-env");
  });

  it("reads a mounted secret file (trailing newline trimmed)", () => {
    vi.stubEnv("DEMO_SECRET_FILE", secretFile("from-file\n"));
    expect(readSecret("DEMO_SECRET")).toBe("from-file");
  });

  it("is undefined when neither is set", () => {
    expect(readSecret("UNSET_DEMO_SECRET")).toBeUndefined();
  });

  it("refuses both at once instead of guessing", () => {
    vi.stubEnv("DEMO_SECRET", "a");
    vi.stubEnv("DEMO_SECRET_FILE", secretFile("b"));
    expect(() => readSecret("DEMO_SECRET")).toThrow(/either DEMO_SECRET or DEMO_SECRET_FILE/);
  });

  it("fails loudly on a missing file", () => {
    vi.stubEnv("DEMO_SECRET_FILE", "/nonexistent/secret");
    expect(() => readSecret("DEMO_SECRET")).toThrow(/cannot read/);
  });
});
