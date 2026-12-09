"use client";

import { useEffect } from "react";
import type { RefObject } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

interface ModalDialogOptions {
  /** @default true */
  active?: boolean;
  /** Focused on open; the dialog itself (needs `tabIndex={-1}`) when absent. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Focused on close; the element focused before opening when absent. */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

// How many open dialogs made each element inert: nested dialogs share ancestors.
const inertOwners = new Map<Element, number>();

/**
 * Makes everything outside `layer` inert: the siblings of `layer` and of each of its
 * ancestors up to <body>. Returns the undo. Elements already inert for another reason
 * are left alone.
 */
function makeOutsideInert(layer: HTMLElement): () => void {
  const touched: Element[] = [];

  for (let node: HTMLElement | null = layer; node && node !== document.body;) {
    const parent: HTMLElement | null = node.parentElement;
    if (!parent) break;

    for (const sibling of Array.from(parent.children)) {
      if (sibling === node) continue;

      const owners = inertOwners.get(sibling) ?? 0;
      if (owners === 0 && sibling.hasAttribute("inert")) continue;

      inertOwners.set(sibling, owners + 1);
      sibling.setAttribute("inert", "");
      touched.push(sibling);
    }

    node = parent;
  }

  return () => {
    for (const element of touched) {
      const owners = (inertOwners.get(element) ?? 1) - 1;

      if (owners > 0) {
        inertOwners.set(element, owners);
      } else {
        inertOwners.delete(element);
        element.removeAttribute("inert");
      }
    }
  };
}

/** Locks page scroll, padding by the scrollbar width so the page doesn't shift. */
function lockBodyScroll(): () => void {
  const body = document.body;
  const previousOverflow = body.style.overflow;
  const previousPaddingRight = body.style.paddingRight;

  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
  const currentPaddingRight = Number.parseFloat(window.getComputedStyle(body).paddingRight) || 0;

  body.style.overflow = "hidden";

  if (scrollbarWidth > 0) {
    body.style.paddingRight = `${currentPaddingRight + scrollbarWidth}px`;
  }

  return () => {
    body.style.overflow = previousOverflow;
    body.style.paddingRight = previousPaddingRight;
  };
}

// -----------------------------------------------------------------------------
// Hook
// -----------------------------------------------------------------------------

/**
 * Modal dialog behaviour (WAI-ARIA APG): traps Tab, moves focus in on open and back on
 * close, makes the rest of the page inert and locks page scroll. The dialog's parent
 * is taken as the overlay layer (scrim + dialog), which stays interactive. Escape is the
 * caller's: what it does differs per dialog.
 */
export function useModalDialog(
  dialogRef: RefObject<HTMLElement | null>,
  { active = true, initialFocusRef, returnFocusRef }: ModalDialogOptions = {},
) {
  useFocusTrap(dialogRef, active);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!active || !dialog) return;

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const returnTarget = returnFocusRef?.current ?? opener;

    const restoreOutside = makeOutsideInert(dialog.parentElement ?? dialog);
    const unlockScroll = lockBodyScroll();

    (initialFocusRef?.current ?? dialog).focus({ preventScroll: true });

    return () => {
      unlockScroll();
      // Before refocusing: an inert opener can't take focus.
      restoreOutside();

      if (returnTarget?.isConnected) {
        returnTarget.focus({ preventScroll: true });
      }
    };
  }, [dialogRef, active, initialFocusRef, returnFocusRef]);
}
