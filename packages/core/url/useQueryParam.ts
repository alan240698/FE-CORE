"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { z } from "zod";

/**
 * Type-safe read/write for one scalar URL query param. Zod `safeParse` with fallback to
 * `defaultValue`: a tampered URL is routine, not a crash. basePath-safe: `usePathname()`
 * omits it and `router.push()` re-adds it.
 * Never put tokens, session ids or emails here: URLs leak via history, logs and `Referer`.
 */
export function useQueryParam<T>(
  key: string,
  schema: z.ZodType<T>,
  defaultValue: T,
): [T, (value: T | undefined) => void] {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const raw = searchParams.get(key);
  const parsed = raw === null ? undefined : schema.safeParse(raw);
  const value = parsed?.success ? parsed.data : defaultValue;

  const setValue = useCallback(
    (next: T | undefined) => {
      const params = new URLSearchParams(searchParams.toString());
      if (next === undefined) {
        params.delete(key);
      } else {
        params.set(key, String(next));
      }
      const query = params.toString();
      router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [key, pathname, router, searchParams],
  );

  return [value, setValue];
}
