// @vitest-environment jsdom
import { describe, it, expect, beforeAll, afterEach, afterAll, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { StoreProvider } from "../store/Provider";
import { keepSafeMenuItems, useGetMenuQuery, useGrantedMenuPaths } from "./useMenu";

/** Proves useMenu's Zod validation rejects malformed data. */
const server = setupServer();
beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

function MenuProbe() {
  const { data, isError } = useGetMenuQuery();
  if (isError) return <p role="alert">ERROR</p>;
  return <p>{data ? `OK:${data.length}` : "loading"}</p>;
}

describe("useMenu - getMenu Zod validation", () => {
  it("accepts a schema-valid response", async () => {
    server.use(
      http.get("*/me/menu", () => HttpResponse.json([{ label: "IT Ticket", path: "/it-ticket" }])),
    );

    render(
      <StoreProvider>
        <MenuProbe />
      </StoreProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText("OK:1")).toBeInTheDocument();
    });
  });

  it("rejects a response missing a required field - surfaces as isError, not a silent pass-through", async () => {
    server.use(
      // Missing required "path".
      http.get("*/me/menu", () => HttpResponse.json([{ label: "IT Ticket" }])),
    );

    render(
      <StoreProvider>
        <MenuProbe />
      </StoreProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("ERROR");
    });
  });
});

describe("keepSafeMenuItems", () => {
  it("drops items (and their children) whose path is not a safe link, keeps the rest", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const menu = keepSafeMenuItems([
      { label: "Home", path: "/" },
      { label: "Bad", path: "javascript:alert(1)", children: [{ label: "Child", path: "/x" }] },
      {
        label: "Tickets",
        path: "/it-ticket",
        children: [
          { label: "Docs", path: "https://docs.example.com" },
          { label: "Data", path: "data:text/html,x" },
        ],
      },
    ]);

    expect(menu).toEqual([
      { label: "Home", path: "/" },
      {
        label: "Tickets",
        path: "/it-ticket",
        children: [{ label: "Docs", path: "https://docs.example.com" }],
      },
    ]);
    vi.restoreAllMocks();
  });
});

describe("useGrantedMenuPaths", () => {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <StoreProvider>{children}</StoreProvider>
  );

  it("is null until the menu loads, then every path including nested ones", async () => {
    server.use(
      http.get("*/me/menu", () =>
        HttpResponse.json([
          {
            label: "IT Ticket",
            path: "/it-ticket",
            children: [{ label: "SLA", path: "/it-ticket/sla" }],
          },
        ]),
      ),
    );

    const { result } = renderHook(() => useGrantedMenuPaths(), { wrapper });
    expect(result.current).toBeNull();

    await waitFor(() => expect(result.current).not.toBeNull());
    expect([...(result.current ?? [])]).toEqual(["/it-ticket", "/it-ticket/sla"]);
  });

  it.each([
    [500, undefined],
    [404, undefined],
    [403, null],
  ])("on HTTP %i becomes %s", async (status, expected) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.get("*/me/menu", () => new HttpResponse(null, { status })));

    const { result } = renderHook(() => useGrantedMenuPaths(), { wrapper });

    // null while loading; the error then settles it.
    await waitFor(() => expect(result.current).toBe(expected));
    if (expected === null) {
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(result.current).toBeNull();
    }
    vi.restoreAllMocks();
  });
});
