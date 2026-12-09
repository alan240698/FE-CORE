"use client";

import Link from "next/link";
import { getApiErrorKind, useGetMenuQuery } from "@archetype/core";
import { useShellMessages } from "../messages/useShellMessages";

/** The signed-in user's modules, from the backend's permission-filtered `/me/menu`
 * (unsafe links are already dropped by `useGetMenuQuery`). */
export function Nav() {
  const { data: menu, error, isLoading, isError } = useGetMenuQuery();
  const t = useShellMessages();

  if (isLoading) return <p role="status">{t.navLoading}</p>;
  // A refused menu (403) means "nothing granted", not a failure.
  if (isError && getApiErrorKind(error) === "forbidden") return <p>{t.navEmpty}</p>;
  if (isError || !menu) return <p role="alert">{t.navError}</p>;
  if (menu.length === 0) return <p>{t.navEmpty}</p>;

  return (
    <nav aria-label="Main navigation">
      <ul className="flex flex-col gap-2">
        {menu.map((item) => (
          <li key={item.path}>
            <Link href={item.path} className="text-primary underline">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
