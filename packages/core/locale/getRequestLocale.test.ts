import { describe, it, expect, vi, beforeEach } from "vitest";

let jar = new Map<string, string>();
vi.mock("next/headers", () => ({
  cookies: () =>
    Promise.resolve({
      get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    }),
}));

const { getRequestLocale } = await import("./getRequestLocale");
const { getRequestTimeZone } = await import("../datetime/server/getRequestTimeZone");

beforeEach(() => {
  jar = new Map();
});

describe("preference cookies", () => {
  it("reads the current cookie names", async () => {
    jar.set("archetype-locale", "vi");
    jar.set("archetype-timezone", "Asia/Tokyo");

    await expect(getRequestLocale()).resolves.toBe("vi");
    await expect(getRequestTimeZone()).resolves.toBe("Asia/Tokyo");
  });

  it("falls back to the legacy names so nobody loses a saved choice", async () => {
    jar.set("locale", "vi");
    jar.set("timezone", "Asia/Tokyo");

    await expect(getRequestLocale()).resolves.toBe("vi");
    await expect(getRequestTimeZone()).resolves.toBe("Asia/Tokyo");
  });

  it("prefers the current name over the legacy one", async () => {
    jar.set("archetype-locale", "en");
    jar.set("locale", "vi");

    await expect(getRequestLocale()).resolves.toBe("en");
  });
});
