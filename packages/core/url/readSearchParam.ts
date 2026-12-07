/** Next.js's `searchParams` shape (a page's `PageProps["searchParams"]`, awaited). */
export type SearchParamsRecord = Record<string, string | string[] | undefined>;

/**
 * One query param as a single string, or `null`. A repeated param (`?a=1&a=2`) arrives
 * as an array - only its first value counts, so a crafted URL can't smuggle a 2nd value
 * past code that expects a string.
 */
export function readSearchParam(params: SearchParamsRecord, name: string): string | null {
  const value = params[name];
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}
