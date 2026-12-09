import { z } from "zod";
import { baseApi } from "../store/baseApi";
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
