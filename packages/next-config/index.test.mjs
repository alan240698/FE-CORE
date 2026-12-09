import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const { withBaseConfig } = createRequire(import.meta.url)("./index.js");

async function headerMap(config) {
  const [entry] = await config.headers();
  return Object.fromEntries(entry.headers.map(({ key, value }) => [key, value]));
}

describe("withBaseConfig security headers", () => {
  it("sends every base security header on every path", async () => {
    const config = withBaseConfig();
    const [entry] = await config.headers();
    const headers = await headerMap(config);

    expect(entry.source).toBe("/:path*");
    expect(headers["X-Frame-Options"]).toBe("DENY");
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["Cross-Origin-Opener-Policy"]).toBe("same-origin");
    expect(headers["Strict-Transport-Security"]).toContain("max-age=63072000");
  });

  it("leaves the Content-Security-Policy to the proxy (it needs a per-request nonce)", async () => {
    expect(await headerMap(withBaseConfig())).not.toHaveProperty("Content-Security-Policy");
  });

  it("appends an app's own headers without dropping the base ones", async () => {
    const config = withBaseConfig({
      headers: async () => [
        { source: "/:path*", headers: [{ key: "X-App", value: "1" }] },
        { source: "/files/:path*", headers: [{ key: "Cache-Control", value: "no-store" }] },
      ],
    });
    const entries = await config.headers();

    expect(entries).toHaveLength(2);
    expect(await headerMap(config)).toMatchObject({ "X-App": "1", "X-Frame-Options": "DENY" });
  });

  it("refuses an app header that sets the CSP (only the proxy may)", async () => {
    const config = withBaseConfig({
      headers: async () => [
        {
          source: "/:path*",
          headers: [{ key: "Content-Security-Policy", value: "default-src *" }],
        },
      ],
    });

    await expect(config.headers()).rejects.toThrow(/Content-Security-Policy/);
  });

  it("refuses an app header that would redefine a base security header", async () => {
    const config = withBaseConfig({
      headers: async () => [
        { source: "/embed/:path*", headers: [{ key: "x-frame-options", value: "SAMEORIGIN" }] },
      ],
    });

    await expect(config.headers()).rejects.toThrow(/x-frame-options/);
  });
});

describe("withBaseConfig merging", () => {
  it("keeps the base transpile/optimize lists and appends the app's", () => {
    const config = withBaseConfig({
      transpilePackages: ["some-lib"],
      experimental: { optimizePackageImports: ["date-icons"], typedRoutes: true },
    });

    expect(config.transpilePackages).toEqual(
      expect.arrayContaining(["@archetype/core", "some-lib"]),
    );
    expect(config.experimental.optimizePackageImports).toEqual(["lucide-react", "date-icons"]);
    expect(config.experimental.typedRoutes).toBe(true);
  });

  it("never lets an app turn X-Powered-By back on", () => {
    expect(withBaseConfig({ poweredByHeader: true }).poweredByHeader).toBe(false);
  });

  it("lets an app override plain settings such as output", () => {
    expect(withBaseConfig({ output: "export" }).output).toBe("export");
  });
});
