import { describe, it, expect } from "vitest";
import { CalendarDateSchema, InstantSchema } from "./schemas";

describe("InstantSchema", () => {
  it("accepts both zone forms the backend sends, and keeps the string as is", () => {
    expect(InstantSchema.parse("2026-12-07T03:00:00.000000Z")).toBe("2026-12-07T03:00:00.000000Z");
    expect(InstantSchema.parse("2026-12-07T03:00:00+00:00")).toBe("2026-12-07T03:00:00+00:00");
  });

  it("rejects a pre-formatted or zone-less string", () => {
    expect(InstantSchema.safeParse("07/12/2026 10:00").success).toBe(false);
    expect(InstantSchema.safeParse("2026-12-07 10:00:00").success).toBe(false);
  });
});

describe("CalendarDateSchema", () => {
  it("outputs canonical YYYY-MM-DD, also from the legacy midnight-UTC form", () => {
    expect(CalendarDateSchema.parse("2026-12-07")).toBe("2026-12-07");
    expect(CalendarDateSchema.parse("2026-12-07T00:00:00.000000Z")).toBe("2026-12-07");
  });

  it("rejects an impossible day or a real timestamp", () => {
    expect(CalendarDateSchema.safeParse("2026-02-30").success).toBe(false);
    expect(CalendarDateSchema.safeParse("2026-12-07T10:00:00Z").success).toBe(false);
  });
});
