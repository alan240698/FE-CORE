import { describe, it, expect } from "vitest";
import { openSealedToken, parseCookieSecrets, readJwtExpiry, sealToken } from "./sealedToken";

const SECRET = "a".repeat(32);
const OTHER_SECRET = "b".repeat(32);
const NOW = 1_800_000_000;

function jwtWith(claims: object): string {
  const encode = (value: object) => btoa(JSON.stringify(value)).replace(/=+$/, "");
  return `${encode({ alg: "HS256" })}.${encode(claims)}.signature`;
}

describe("sealToken / openSealedToken", () => {
  it("round-trips a token", async () => {
    const sealed = await sealToken("access-1", NOW + 60, SECRET);
    await expect(openSealedToken(sealed, [SECRET], NOW)).resolves.toBe("access-1");
  });

  it("never exposes the token in the sealed value", async () => {
    const sealed = await sealToken("access-token-plaintext", NOW + 60, SECRET);
    expect(sealed).not.toContain("access-token-plaintext");
    expect(sealed.startsWith("v1.")).toBe(true);
  });

  it("uses a fresh IV every time", async () => {
    const first = await sealToken("t", NOW + 60, SECRET);
    const second = await sealToken("t", NOW + 60, SECRET);
    expect(first).not.toBe(second);
  });

  it("refuses an expired token", async () => {
    const sealed = await sealToken("t", NOW, SECRET);
    await expect(openSealedToken(sealed, [SECRET], NOW)).resolves.toBeNull();
  });

  it("refuses a value sealed with an unknown secret", async () => {
    const sealed = await sealToken("t", NOW + 60, OTHER_SECRET);
    await expect(openSealedToken(sealed, [SECRET], NOW)).resolves.toBeNull();
  });

  it("opens with any secret in the list (rotation)", async () => {
    const sealed = await sealToken("t", NOW + 60, OTHER_SECRET);
    await expect(openSealedToken(sealed, [SECRET, OTHER_SECRET], NOW)).resolves.toBe("t");
  });

  it("refuses a tampered value", async () => {
    const sealed = await sealToken("t", NOW + 60, SECRET);
    const [version, iv, ciphertext = ""] = sealed.split(".");
    const flipped = (ciphertext[0] === "A" ? "B" : "A") + ciphertext.slice(1);
    await expect(openSealedToken(`${version}.${iv}.${flipped}`, [SECRET], NOW)).resolves.toBeNull();
  });

  it.each(["", "garbage", "v2.a.b", "v1.a", "v1.a.b.c", "v1.!!!.???"])(
    "refuses malformed input %j",
    async (value) => {
      await expect(openSealedToken(value, [SECRET], NOW)).resolves.toBeNull();
    },
  );
});

describe("parseCookieSecrets", () => {
  it("splits a comma-separated list and ignores blanks", () => {
    expect(parseCookieSecrets(` ${SECRET} , ${OTHER_SECRET},`)).toEqual([SECRET, OTHER_SECRET]);
    expect(parseCookieSecrets(undefined)).toEqual([]);
    expect(parseCookieSecrets("")).toEqual([]);
  });

  it("throws on a secret that is too short", () => {
    expect(() => parseCookieSecrets("short")).toThrow(/at least 32/);
  });
});

describe("readJwtExpiry", () => {
  it("reads the exp claim", () => {
    expect(readJwtExpiry(jwtWith({ exp: NOW }))).toBe(NOW);
  });

  it("returns null for a non-JWT or a token without exp", () => {
    expect(readJwtExpiry("opaque-token")).toBeNull();
    expect(readJwtExpiry(jwtWith({ sub: "1" }))).toBeNull();
    expect(readJwtExpiry("a.%%%.c")).toBeNull();
  });
});
