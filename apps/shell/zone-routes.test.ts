import { afterEach, describe, expect, it, vi } from "vitest";
import zoneRoutes from "./zone-routes.generated.js";

const itTicket = zoneRoutes.find((route) => route.prefix === "/it-ticket");

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("zone routes", () => {
  it("routes internal modules only", () => {
    expect(itTicket).toBeDefined();
  });

  it("uses a configured http(s) origin", () => {
    vi.stubEnv("ZONE_URL_IT_TICKET", "http://it-ticket-web:3000/");
    expect(itTicket?.resolveOrigin()).toBe("http://it-ticket-web:3000");
  });

  it.each([
    "not a url",
    "ftp://it-ticket-web",
    "javascript:alert(1)",
    "http://it-ticket-web:3000/path",
    "http://user:pass@it-ticket-web:3000",
    "http://it-ticket-web:3000?x=1",
  ])("refuses %s - requests and cookies would go there", (value) => {
    vi.stubEnv("ZONE_URL_IT_TICKET", value);
    expect(() => itTicket?.resolveOrigin()).toThrow(/must be an http\(s\) origin/);
  });

  it("falls back to the local-dev origin outside production only", () => {
    vi.stubEnv("ZONE_URL_IT_TICKET", "");
    vi.stubEnv("NODE_ENV", "development");
    expect(itTicket?.resolveOrigin()).toMatch(/^http:\/\/localhost:\d+$/);

    vi.stubEnv("NODE_ENV", "production");
    expect(() => itTicket?.resolveOrigin()).toThrow(/is not set/);
  });
});
