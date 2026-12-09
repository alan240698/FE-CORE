import { useMemo } from "react";
import { z } from "zod";
import { baseApi } from "../store/baseApi";
import { getApiErrorKind } from "../api-client/apiErrorKind";
import type { ApiErrorKind } from "../api-client/apiErrorKind";
import { parseApiResponse } from "../api-client/parseApiResponse";
import { isSafeHref } from "../url/safeHref";

/** The signed-in user's menu, already permission-filtered by the backend. */
export const MENU_PATH = "/me/menu";

export interface MenuItem {
  label: string;
  path: string;
  children?: MenuItem[];
}

// Recursive type: hand-written, since z.infer can't resolve z.lazy() self-references.
const MenuItemSchema: z.ZodType<MenuItem> = z.lazy(() =>
  z.object({
    label: z.string(),
    path: z.string(),
    children: z.array(MenuItemSchema).optional(),
  }),
);

/**
 * Drops (and logs) items with an unsafe `path`: it goes into `<Link href>`, so a
 * `javascript:`/`data:` value would be XSS. The rest of the menu still renders.
 */
export function keepSafeMenuItems(items: MenuItem[]): MenuItem[] {
  return items.flatMap((item) => {
    if (!isSafeHref(item.path)) {
      console.error(`getMenu: dropped a menu item with an unsafe path: ${item.label}`);
      return [];
    }
    return [item.children ? { ...item, children: keepSafeMenuItems(item.children) } : item];
  });
}

const menuApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMenu: builder.query<MenuItem[], void>({
      query: () => MENU_PATH,
      transformResponse: (raw) =>
        keepSafeMenuItems(parseApiResponse(z.array(MenuItemSchema), raw, "getMenu")),
    }),
  }),
});

export const { useGetMenuQuery } = menuApi;

function collectPaths(items: MenuItem[], into: Set<string>): Set<string> {
  for (const item of items) {
    into.add(item.path);
    if (item.children) collectPaths(item.children, into);
  }
  return into;
}

/**
 * What the user's menu says about which pages to offer:
 * - a Set: the menu loaded - offer exactly these paths;
 * - `null`: not known yet, or the menu itself refused this user (401/403) - offer only
 *   what is always visible;
 * - `undefined`: the menu is unavailable (no such route yet, 5xx, network) - offer every
 *   page. Safe: hiding a link is UX only, the backend authorizes every call itself.
 */
export type MenuGrants = ReadonlySet<string> | null | undefined;

/** Menu errors that mean "this user may not see the menu" - restrict, don't open up. */
const RESTRICTING_MENU_ERRORS: ReadonlySet<ApiErrorKind> = new Set(["unauthorized", "forbidden"]);

/** The signed-in user's menu grants (nested items included) - see `MenuGrants`. */
export function useGrantedMenuPaths(): MenuGrants {
  const { data, error } = useGetMenuQuery();

  return useMemo(() => {
    if (data) return collectPaths(data, new Set());
    if (error === undefined) return null;
    return RESTRICTING_MENU_ERRORS.has(getApiErrorKind(error)) ? null : undefined;
  }, [data, error]);
}
