// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export type ListNavigationKey = "ArrowDown" | "ArrowUp" | "Home" | "End";

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

const LIST_NAVIGATION_KEYS: ReadonlySet<string> = new Set<ListNavigationKey>([
  "ArrowDown",
  "ArrowUp",
  "Home",
  "End",
]);

export function isListNavigationKey(key: string): key is ListNavigationKey {
  return LIST_NAVIGATION_KEYS.has(key);
}

/**
 * The index a key moves to in a list of `length` entries. Arrows wrap around; with no
 * current entry (`current < 0`) ArrowDown starts at the top and ArrowUp at the bottom.
 * `null` for an empty list.
 */
export function getNextListIndex(
  key: ListNavigationKey,
  current: number,
  length: number,
): number | null {
  if (length === 0) return null;

  const last = length - 1;

  switch (key) {
    case "Home":
      return 0;
    case "End":
      return last;
    case "ArrowDown":
      return current < 0 || current >= last ? 0 : current + 1;
    case "ArrowUp":
      return current <= 0 || current > last ? last : current - 1;
  }
}
