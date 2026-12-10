import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  CSP_SOURCE_PROTOCOLS,
  ModuleListSchema,
  assertDisjointEnvNames,
  assertEnvRecord,
  commaListOf,
  hostname,
  httpsBaseUrl,
  ianaTimeZone,
  moduleName,
  originList,
  unsetSecret,
} from "./schemas";
import {
  basePathFor,
  envVarName,
  healthCheckPath,
  resolveOriginBody,
  traefikRule,
} from "../scripts/generate-infra/module-info";

const ok = (schema: { safeParse: (v: unknown) => { success: boolean } }, value: unknown) =>
  schema.safeParse(value).success;

describe("module names", () => {
  it("accepts lowercase kebab-case", () => {
    for (const name of ["hrm", "abi-report", "it-ticket", "a1"])
      assert.ok(ok(moduleName, name), name);
  });

  it("rejects anything that can't be a URL prefix, folder and service name", () => {
    for (const name of ["", "HRM", "-hrm", "hrm-", "a--b", "a_b", "../x", "a b", "a".repeat(41)]) {
      assert.ok(!ok(moduleName, name), name);
    }
  });

  it("rejects names the shell owns", () => {
    for (const name of ["shell", "api", "auth", "login"]) assert.ok(!ok(moduleName, name), name);
  });
});

describe("hostname", () => {
  it("accepts a bare lowercase hostname", () => {
    assert.ok(ok(hostname, "dml.archetype-group.com"));
  });

  it("rejects a scheme, port, path, uppercase, injection or a single label", () => {
    for (const value of [
      "https://dml.example.com",
      "dml.example.com:443",
      "dml.example.com/x",
      "DML.example.com",
      "dml.example.com.",
      "a`) || Host(`evil.com",
      "localhost",
      "-a.example.com",
    ]) {
      assert.ok(!ok(hostname, value), value);
    }
  });
});

describe("module list", () => {
  it("parses internal and standalone modules", () => {
    const parsed = ModuleListSchema.parse([
      { name: "it-ticket", zone: "internal" },
      { name: "dml", zone: "standalone", domain: "dml.example.com" },
    ]);
    assert.equal(parsed.length, 2);
  });

  it("rejects duplicates, a domain on an internal module and unknown keys", () => {
    const invalid: unknown[] = [
      [
        { name: "a", zone: "internal" },
        { name: "a", zone: "internal" },
      ],
      [
        { name: "a", zone: "standalone", domain: "x.example.com" },
        { name: "b", zone: "standalone", domain: "x.example.com" },
      ],
      [{ name: "a", zone: "internal", domain: "x.example.com" }],
      [{ name: "a", zone: "standalone" }],
      [{ name: "a", zone: "internal", team: "x" }],
      [{ name: "a", zone: "edge" }],
    ];
    for (const value of invalid) assert.ok(!ok(ModuleListSchema, value), JSON.stringify(value));
  });
});

describe("derived routing", () => {
  it("matches an internal module's exact prefix or below it only", () => {
    const mod = { name: "it-ticket", zone: "internal" } as const;
    assert.equal(traefikRule(mod), "Path(`/it-ticket`) || PathPrefix(`/it-ticket/`)");
    assert.equal(basePathFor(mod), "/it-ticket");
    assert.equal(healthCheckPath(mod), "/it-ticket/api/health");
    assert.equal(envVarName(mod.name), "ZONE_URL_IT_TICKET");
  });

  it("routes a standalone module by host, at its domain's root", () => {
    const mod = { name: "dml", zone: "standalone", domain: "dml.example.com" } as const;
    assert.equal(traefikRule(mod), "Host(`dml.example.com`)");
    assert.equal(basePathFor(mod), null);
    assert.equal(healthCheckPath(mod), "/api/health");
    // Never proxied by the shell: that would send this domain's cookies to another origin.
    assert.throws(() => resolveOriginBody(mod), /not proxied/);
  });
});

describe("environment values", () => {
  it("requires a clean https API base", () => {
    assert.ok(ok(httpsBaseUrl, "https://api.example.com"));
    assert.ok(ok(httpsBaseUrl, "https://api.example.com/v1"));
    for (const value of [
      "http://api.example.com",
      "javascript:alert(1)",
      "https://api.example.com/",
      "https://user:pass@api.example.com",
      "https://api.example.com?x=1",
      "https://api.example.com#x",
    ]) {
      assert.ok(!ok(httpsBaseUrl, value), value);
    }
  });

  it("checks time zones and comma lists", () => {
    assert.ok(ok(ianaTimeZone, "Asia/Ho_Chi_Minh"));
    assert.ok(!ok(ianaTimeZone, "Mars/Base"));
    const methods = commaListOf(["sso", "password"]);
    for (const value of ["sso", "password", "sso,password"]) assert.ok(ok(methods, value), value);
    for (const value of ["", "sso,sso", "sso,", "otp", "sso password"]) {
      assert.ok(!ok(methods, value), value);
    }
  });

  it("accepts only origins with each CSP directive's protocols", () => {
    const img = originList(CSP_SOURCE_PROTOCOLS.CSP_IMG_SRC);
    const connect = originList(CSP_SOURCE_PROTOCOLS.CSP_CONNECT_SRC);
    assert.ok(ok(img, ""));
    assert.ok(ok(img, "https://a.example.com https://b.example.com:8443"));
    assert.ok(ok(connect, "wss://ws.example.com"));
    for (const value of [
      "http://a.example.com",
      "wss://a.example.com",
      "https://a.com/x",
      "*",
      "https://a.com;",
      "https://a.com;script-src",
      "https://a.com,b.com",
    ]) {
      assert.ok(!ok(img, value), value);
    }
  });

  it("never accepts a committed secret value", () => {
    assert.ok(ok(unsetSecret, ""));
    assert.ok(!ok(unsetSecret, "s3cret"));
  });
});

describe("env records", () => {
  it("keeps server values out of the NEXT_PUBLIC_ namespace and vice versa", () => {
    assert.throws(
      () => assertEnvRecord("t", "server", { NEXT_PUBLIC_SECRET: "x" }),
      /must not start/,
    );
    assert.throws(() => assertEnvRecord("t", "public", { API_URL: "x" }), /must start/);
    assert.doesNotThrow(() =>
      assertEnvRecord("t", "server", { CSP_IMG_SRC: "https://a.com https://b.com" }),
    );
  });

  it("rejects names and values that would break or inject into generated files", () => {
    assert.throws(() => assertEnvRecord("t", "server", { "bad-name": "x" }), /UPPER_SNAKE_CASE/);
    for (const value of ['a"b', "a\nB=1", "$(id)", "a`b", "a\\b", "a'b"]) {
      assert.throws(
        () => assertEnvRecord("t", "server", { NAME: value }),
        /quote/,
        JSON.stringify(value),
      );
    }
  });

  it("rejects a name defined in two groups", () => {
    assert.throws(() => assertDisjointEnvNames({ a: { X: 1 }, b: { X: 2 } }), /both a and b/);
  });
});
