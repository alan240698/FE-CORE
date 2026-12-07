"use client";

import { useCallback } from "react";
import DOMPurify from "dompurify";

export interface UseInputSanitizerOptions {
  /** Allowed HTML tags; an empty array (default) strips ALL tags - plain-text-only
   * output, the safest default for a field whose real shape isn't pinned down yet (a
   * name, a title, a plain-text comment). Pass a real allow-list only for a field
   * genuinely expected to carry limited rich text (e.g. `["b", "i", "a"]`). */
  allowedTags?: string[];
  allowedAttributes?: string[];
}

export interface UseInputSanitizerResult {
  /**
   * Strips disallowed tags/attributes and neutralizes dangerous URLs (DOMPurify
   * rejects a `javascript:` `href`/`src` as part of its own sanitization - React's own
   * JSX escaping does NOT cover attribute URLs, only text content, so this matters even
   * though every value is already going through React).
   *
   * Call this AT THE POINT OF USE - right before sending to an API, or right before
   * `dangerouslySetInnerHTML` if that's ever genuinely needed (see
   * `.claude/rules/components-and-hooks.md` #7) - not necessarily on every keystroke.
   * Sanitizing into state on every keystroke can silently rewrite characters the user
   * is actively typing (e.g. a `<` they haven't finished a tag with yet); sanitizing at
   * the sink instead avoids that while still never letting unsafe markup reach an API
   * or the DOM.
   */
  sanitize: (value: string) => string;
}

/**
 * A thin, centralized wrapper over DOMPurify - intentionally a real, battle-tested
 * sanitizer, not a hand-rolled regex strip (`.claude/rules/general.md` #11: a
 * well-tested dependency beats rewriting security-critical logic to save an install).
 * `dompurify` ships its own TypeScript types, no separate `@types/dompurify` needed.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: a field whose value is ever
 * rendered as HTML (not just as React text content) or forwarded somewhere that
 * renders HTML - 0 such field exists in either app today (every current text field is
 * plain-text, already safe via React's own escaping).
 */
export function useInputSanitizer({
  allowedTags = [],
  allowedAttributes = [],
}: UseInputSanitizerOptions = {}): UseInputSanitizerResult {
  const sanitize = useCallback(
    (value: string) =>
      DOMPurify.sanitize(value, {
        ALLOWED_TAGS: allowedTags,
        ALLOWED_ATTR: allowedAttributes,
      }),
    [allowedTags, allowedAttributes],
  );

  return { sanitize };
}
