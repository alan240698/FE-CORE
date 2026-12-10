"use client";

import { useEffect, useState } from "react";

export interface UseLazyLoadOptions {
  root?: Element | null;
  rootMargin?: string;
  threshold?: number | number[];
  /** Stop observing once visible (lazy-load once). `false` keeps tracking both ways, e.g.
   * to pause a video. Default `true`. */
  once?: boolean;
}

export interface UseLazyLoadResult<T extends Element> {
  /** Callback ref for the observed element. A callback (not a `RefObject`) so the effect
   * re-runs as soon as the node attaches, without a second render. */
  ref: (node: T | null) => void;
  isVisible: boolean;
}

/**
 * Whether an element is (or has been) in the viewport, via `IntersectionObserver`.
 * Only reports visibility. Fails open: without `IntersectionObserver` it reports
 * `isVisible: true` so content is never hidden.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useLazyLoad<T extends Element = Element>({
  root = null,
  rootMargin = "0px",
  threshold = 0,
  once = true,
}: UseLazyLoadOptions = {}): UseLazyLoadResult<T> {
  const [node, setNode] = useState<T | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  // Compared by value: an inline `[0, 0.5]` is a new array each render and would
  // recreate the observer every render.
  const thresholdKey = Array.isArray(threshold) ? threshold.join(",") : String(threshold);
  const isDone = once && isVisible;

  useEffect(() => {
    if (!node || isDone) return;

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
      { root, rootMargin, threshold: thresholdKey.split(",").map(Number) },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [node, root, rootMargin, thresholdKey, once, isDone]);

  return { ref: setNode, isVisible };
}
