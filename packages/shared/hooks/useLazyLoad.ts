"use client";

import { useEffect, useState } from "react";

export interface UseLazyLoadOptions {
  root?: Element | null;
  rootMargin?: string;
  threshold?: number | number[];
  /** Stop observing after the first time it becomes visible - the common "lazy load
   * once" case (an image, a below-the-fold section). `false` keeps tracking visibility
   * both ways, for something that should pause/resume (a video, a live chart).
   * Default `true`. */
  once?: boolean;
}

export interface UseLazyLoadResult<T extends Element> {
  /** Callback ref - attach directly to the element to observe (`<div ref={ref}>`). A
   * callback ref (not a `RefObject`) specifically so this hook's own effect re-runs the
   * moment the real DOM node attaches, instead of needing a 2nd render to notice a
   * `RefObject.current` that was `null` during the first one. */
  ref: (node: T | null) => void;
  isVisible: boolean;
}

/**
 * Whether an element is currently in (or has ever entered) the viewport, via
 * `IntersectionObserver` - never fetches or renders anything itself, only reports
 * visibility; the caller decides what to do with it (mount a heavy component, swap an
 * `<img>`'s real `src` in, start a video).
 *
 * Fails OPEN, not closed, when `IntersectionObserver` isn't available (an old browser,
 * or a non-DOM test env with no polyfill): reports `isVisible: true` immediately
 * rather than silently withholding the content forever - the same "never let a
 * feature-detection gap hide real content" principle as this package's other
 * browser-API hooks.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test. See
 * usePagination.ts's own doc comment for the full rationale behind this round of
 * common hooks. TRIGGER to wire up a real consumer: a genuinely heavy, below-the-fold
 * section/image appears (today's 2 apps are both small, single-viewport pages).
 */
export function useLazyLoad<T extends Element = Element>({
  root = null,
  rootMargin = "0px",
  threshold = 0,
  once = true,
}: UseLazyLoadOptions = {}): UseLazyLoadResult<T> {
  const [node, setNode] = useState<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;

        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setIsVisible(false);
        }
      },
      { root, rootMargin, threshold },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, root, rootMargin, threshold, once]);

  return { ref: setNode, isVisible };
}
