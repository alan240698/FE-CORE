"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";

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

// Module-level, loaded at most once per page regardless of how many useCaptcha()
// instances mount - 2 widgets on the same page (unlikely but not forbidden) share one
// script load.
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
      scriptPromise = null;
      reject(new Error("Failed to load the Cloudflare Turnstile script"));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export interface UseCaptchaOptions {
  /** Cloudflare Turnstile site key - never a secret, safe to ship to the client (the
   * matching secret key is verified server-side only, see
   * `app/Modules/Recruitment/Middleware/VerifyTurnstileToken.php`). */
  siteKey: string;
  theme?: "light" | "dark" | "auto";
}

export interface UseCaptchaResult {
  /** Callback ref - attach to the empty container element the widget renders into. */
  ref: (node: HTMLElement | null) => void;
  /** The current verification token, or `null` before the challenge is solved (or
   * after it expires/errors) - send this to the backend field it expects (e.g.
   * Recruitment's own `TURNSTILE_TOKEN_FIELD`; this hook doesn't hardcode a field
   * name, since Turnstile itself is only wired to one module today). */
  token: string | null;
  /** Whether the widget has finished rendering (script loaded + `render()` called). */
  isReady: boolean;
  /** Turnstile tokens are single-use - call this after a failed submit to get a fresh
   * challenge/token before retrying. */
  reset: () => void;
}

/**
 * Cloudflare Turnstile (NOT reCAPTCHA/hCaptcha) - this is the real captcha this
 * backend actually integrates with (`services.turnstile.enabled`, defaults to
 * **disabled** until DevOps provisions a real site/secret key, scoped to the
 * Recruitment module only - verified by reading the backend repo directly, not
 * guessed). Loads Cloudflare's own script and renders its widget; this hook never
 * talks to Cloudflare or the backend's verify endpoint itself, it only surfaces the
 * token the widget produces for the caller's own submit logic to send.
 *
 * STATUS (2026-12-07): 0 real consumer in apps/ yet - only this file's own test (no
 * Recruitment module exists in this frontend monorepo today, and the backend feature
 * flag is off). See usePagination.ts's own doc comment for the full rationale behind
 * this round of common hooks. TRIGGER to wire up a real consumer: a Recruitment-module
 * frontend page ships AND the backend flag is turned on with a real site key.
 */
export function useCaptcha({ siteKey, theme = "auto" }: UseCaptchaOptions): UseCaptchaResult {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);
  const widgetIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    if (!container) return;

    let cancelled = false;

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
        // Script failed to load (offline, blocked by an extension/CSP) - the widget
        // never renders, `isReady` stays false and the caller's own submit flow should
        // treat "no token yet" the same as any other unsolved-challenge state.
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

  return { ref: setContainer, token, isReady, reset };
}
