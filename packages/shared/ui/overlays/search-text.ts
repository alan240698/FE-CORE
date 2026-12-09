// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

/** Combining marks left by NFD: Vietnamese tones/hats, French accents, ... */
const COMBINING_MARKS = /\p{M}/gu;

/** "đ" is a letter of its own, not a "d" with a mark: NFD keeps it. */
const STROKED_D = /đ/g;

const WHITESPACE = /\s+/;

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

/**
 * Case- and diacritic-insensitive form of a text, so "trang chu" matches "Trang chủ".
 * Each input character folds to zero or more output characters.
 */
export function foldSearchText(text: string): string {
  return text.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase().replace(STROKED_D, "d");
}

/** The folded, non-empty words of a query. */
export function toSearchWords(query: string): string[] {
  return foldSearchText(query).split(WHITESPACE).filter(Boolean);
}

/** Whether every word occurs in an already-folded text. */
export function includesEveryWord(foldedText: string, words: readonly string[]): boolean {
  return words.every((word) => foldedText.includes(word));
}

/**
 * Where `query` occurs in `text`, ignoring case and diacritics, as a range of `text`
 * itself (so the original characters can be highlighted).
 */
export function findFoldedRange(
  text: string,
  query: string,
): { start: number; end: number } | null {
  const foldedQuery = foldSearchText(query);
  if (!foldedQuery) return null;

  let folded = "";
  // Per folded character: the range of the source character it came from.
  const starts: number[] = [];
  const ends: number[] = [];
  let index = 0;

  for (const char of text) {
    const piece = foldSearchText(char);
    const charEnd = index + char.length;

    if (piece.length === 0 && ends.length > 0) {
      // A lone combining mark belongs to the character before it.
      ends[ends.length - 1] = charEnd;
    }

    for (let offset = 0; offset < piece.length; offset += 1) {
      starts.push(index);
      ends.push(charEnd);
    }

    folded += piece;
    index = charEnd;
  }

  const at = folded.indexOf(foldedQuery);
  if (at === -1) return null;

  const start = starts[at];
  const end = ends[at + foldedQuery.length - 1];

  return start === undefined || end === undefined ? null : { start, end };
}
