"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Cloudflare Turnstile's origin. Its challenge runs in an iframe from here, so the CSP
 * must allow it: set `CSP_FRAME_SRC=https://challenges.cloudflare.com` (the script itself
 * loads under 'strict-dynamic', being added by already-trusted code). */
export const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

/** `render=explicit`: this hook calls `turnstile.render()` itself (Cloudflare's documented
 * mode for that), instead of the script scanning the page for widgets. */
const SCRIPT_SRC = `${TURNSTILE_ORIGIN}/turnstile/v0/api.js?render=explicit`;

interface TurnstileRenderOptions {
  sitekey: string;
  theme?: "light" | "dark" | "auto";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
}

interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

// Loaded at most once per page, however many widgets mount.
let scriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      // Forget the failed attempt (and its tag) so a later mount can retry.
      scriptPromise = null;
      script.remove();
      reject(new Error("Failed to load the Cloudflare Turnstile script"));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export interface UseCaptchaOptions {
  /** Turnstile site key - public by design; the secret key is verified server-side only. */
  siteKey: string;
  theme?: "light" | "dark" | "auto";
}

export interface UseCaptchaResult {
  /** Callback ref - attach to the empty container element the widget renders into. */
  ref: (node: HTMLElement | null) => void;
  /** The verification token to send with the form, or `null` until the challenge is
   * solved (and again after it expires or errors). */
  token: string | null;
  /** The widget is rendered (script loaded + `render()` called). */
  isReady: boolean;
  /** The script couldn't load (offline, blocked, CSP) - show a fallback message. */
  failed: boolean;
  /** Tokens are single-use: call after a failed submit to get a fresh challenge. */
  reset: () => void;
}

/**
 * Cloudflare Turnstile (the captcha the backend verifies). Loads Cloudflare's script and
 * renders its widget into `ref`; it never calls Cloudflare or the backend itself - the
 * caller sends `token` with its own request.
 *
 * No consumer yet (rule-of-2 interim): remove if still unused by 2027-02-28.
 */
export function useCaptcha({ siteKey, theme = "auto" }: UseCaptchaOptions): UseCaptchaResult {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const widgetIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!container) return;

    let cancelled = false;
    setFailed(false);

    loadTurnstileScript()
      .then(() => {
        if (cancelled || !window.turnstile) return;

        widgetIdRef.current = window.turnstile.render(container, {
          sitekey: siteKey,
          theme,
          callback: (nextToken) => setToken(nextToken),
          "expired-callback": () => setToken(null),
          "error-callback": () => setToken(null),
        });
        setIsReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      if (widgetIdRef.current) window.turnstile?.remove(widgetIdRef.current);
    };
  }, [container, siteKey, theme]);

  const reset = useCallback(() => {
    setToken(null);
    if (widgetIdRef.current) window.turnstile?.reset(widgetIdRef.current);
  }, []);

  return { ref: setContainer, token, isReady, failed, reset };
}
