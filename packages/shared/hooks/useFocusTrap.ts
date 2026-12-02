"use client";

import { useEffect } from "react";
import type { RefObject } from "react";

// New (2026-12-02, component-quality review). First real consumers: CommandPalette
// and NewTabDialog's desktop panel + mobile sheet - all 3 are `aria-modal="true"`
// dialogs with no focus trap, a real WAI-ARIA Dialog (Modal) pattern violation found
// during a manual audit (axe-core does not reliably catch a missing focus trap, so it
// wasn't caught by this repo's existing e2e a11y gate).

// Exported so a caller needing "the first focusable thing in here" for a different
// reason (menu.tsx's Escape handling re-focuses the anchor's own first focusable
// element) can reuse the same definition instead of a second, driftable copy.
export const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab/Shift+Tab cycling within `containerRef` while `active` - the standard
 * modal-dialog focus trap (wraps from the last focusable element back to the first,
 * and vice versa for Shift+Tab), so a keyboard user can never Tab out to the page
 * behind an open, `aria-modal="true"` overlay.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    container.addEventListener("keydown", onKeyDown);
    return () => container.removeEventListener("keydown", onKeyDown);
  }, [containerRef, active]);
}
