/** Next.js's awaited `searchParams` shape. */
export type SearchParamsRecord = Record<string, string | string[] | undefined>;

/** One query param as a string, or `null`. For a repeated param only the first value counts. */
export function readSearchParam(params: SearchParamsRecord, name: string): string | null {
  const value = params[name];
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}
