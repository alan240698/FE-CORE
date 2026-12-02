"use client";

import { useLocale, SUPPORTED_LOCALES } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { cn } from "../utils/cn";

// Record<Locale, string> (not Record<string, string>) so TypeScript itself catches a
// 3rd SUPPORTED_LOCALES entry with no matching label here, at compile time, instead of
// silently falling back to `candidate.toUpperCase()` at runtime.
const LOCALE_LABEL: Record<Locale, string> = {
  en: "EN",
  vi: "VI",
};

export interface LanguageSwitcherProps {
  /** Accessible group label - e.g. "Language" / "Ngon ngu" (see .claude/rules/general.md #3: no hardcoded UI text in this package). */
  ariaLabel: string;
}

/**
 * Renders every SUPPORTED_LOCALES entry (not a hardcoded 2-button EN/VI pair) - adding
 * a 3rd locale to @archetype/i18n's SUPPORTED_LOCALES later means this component picks
 * it up automatically, no edit needed here.
 */
export function LanguageSwitcher({ ariaLabel }: LanguageSwitcherProps) {
  const { locale, setLocale } = useLocale();

  return (
    <div role="group" aria-label={ariaLabel} className="flex gap-1">
      {SUPPORTED_LOCALES.map((candidate) => (
        <button
          key={candidate}
          type="button"
          aria-pressed={candidate === locale}
          onClick={() => setLocale(candidate)}
          className={cn(
            "rounded px-2 py-1 text-xs font-medium transition-colors",
            candidate === locale
              ? "bg-primary text-white"
              : "text-neutral-600 hover:bg-neutral-100",
          )}
        >
          {LOCALE_LABEL[candidate]}
        </button>
      ))}
    </div>
  );
}
