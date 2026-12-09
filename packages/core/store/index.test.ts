import { describe, it, expect } from "vitest";
import { clearCredentials, setCredentials, signedOut } from "../auth/authSlice";
import { makeSessionPayload } from "../auth/testing/fixtures";
import { baseApi } from "./baseApi";
import { makeStore } from "./index";

/** Seeds one cached query into baseApi. */
async function seedApiCache(store: ReturnType<typeof makeStore>) {
  const api = baseApi.injectEndpoints({
    endpoints: (builder) => ({
      cachedThing: builder.query<string, void>({ queryFn: () => ({ data: "user-a-data" }) }),
    }),
    overrideExisting: true,
  });
  await store.dispatch(api.endpoints.cachedThing.initiate());
}

function cachedQueryCount(store: ReturnType<typeof makeStore>): number {
  return Object.keys(store.getState().api.queries).length;
}

function userPayload(id: string) {
  const session = makeSessionPayload();
  return { ...session, user: { ...session.user, id } };
}

describe("makeStore", () => {
  it("refuses extraReducers that reuse a key core owns", () => {
    expect(() => makeStore({ auth: (state: unknown = null) => state })).toThrow(/auth/);
    expect(() => makeStore({ api: (state: unknown = null) => state })).toThrow(/api/);
  });

  it("accepts a module's own reducer", () => {
    const store = makeStore({ ticket: (state: number = 1) => state });
    expect(store.getState()).toMatchObject({ ticket: 1 });
  });
});

describe("API cache on session changes", () => {
  it("wipes the cache when the user signs out", async () => {
    const store = makeStore();
    store.dispatch(setCredentials(userPayload("a")));
    await seedApiCache(store);
    expect(cachedQueryCount(store)).toBe(1);

    store.dispatch(signedOut());

    expect(cachedQueryCount(store)).toBe(0);
    expect(store.getState().auth.sessionStatus).toBe("anonymous");
  });

  it("wipes the cache when a different user's session arrives", async () => {
    const store = makeStore();
    store.dispatch(setCredentials(userPayload("a")));
    await seedApiCache(store);

    store.dispatch(setCredentials(userPayload("b")));

    expect(cachedQueryCount(store)).toBe(0);
  });

  it("keeps the cache on a refresh for the same user", async () => {
    const store = makeStore();
    store.dispatch(setCredentials(userPayload("a")));
    await seedApiCache(store);

    store.dispatch(setCredentials({ ...userPayload("a"), accessToken: "rotated" }));

    expect(cachedQueryCount(store)).toBe(1);
  });

  it("keeps the cache when a 401 merely finds no session (no refetch loop)", async () => {
    const store = makeStore();
    store.dispatch(setCredentials(userPayload("a")));
    await seedApiCache(store);

    store.dispatch(clearCredentials());

    expect(cachedQueryCount(store)).toBe(1);
  });
});
