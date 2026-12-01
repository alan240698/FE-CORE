"use client";

import Link from "next/link";
import { useGetMenuQuery } from "@archetype/core";
import { pickMessages, useLocale } from "@archetype/i18n";
import { en } from "../messages/en";
import { vi } from "../messages/vi";

/**
 * Real navigation for the shell (host zone) - the actual entry point into each
 * business module's Multi-Zones path (e.g. /it-ticket). Reads the logged-in user's
 * menu from the Laravel backend ("/me/menu", already permission-filtered server-side)
 * rather than hardcoding a module list here, so a module hidden by permissions never
 * shows up - see packages/core/menu/useMenu.ts.
 */
export function Nav() {
  const { data: menu, isLoading, isError } = useGetMenuQuery();
  const { locale } = useLocale();
  const t = pickMessages(locale, { en, vi });

  if (isLoading) return <p role="status">{t.navLoading}</p>;
  if (isError || !menu) return <p role="alert">{t.navError}</p>;
  if (menu.length === 0) return <p>{t.navEmpty}</p>;

  return (
    <nav aria-label="Main navigation">
      <ul className="flex flex-col gap-2">
        {menu.map((item) => (
          <li key={item.path}>
            <Link href={item.path} className="text-ag-teal-700 underline">
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
