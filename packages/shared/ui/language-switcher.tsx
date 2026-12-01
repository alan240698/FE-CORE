"use client";

import { useLocale, SUPPORTED_LOCALES } from "@archetype/i18n";
import { cn } from "./cn";

const LOCALE_LABEL: Record<string, string> = {
  en: "EN",
  vi: "VI",
};

/**
 * Renders every SUPPORTED_LOCALES entry (not a hardcoded 2-button EN/VI pair) - adding
 * a 3rd locale to @archetype/i18n's SUPPORTED_LOCALES later means this component picks
 * it up automatically, no edit needed here.
 */
export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale();

  return (
    <div role="group" aria-label="Language" className="flex gap-1">
      {SUPPORTED_LOCALES.map((candidate) => (
        <button
          key={candidate}
          type="button"
          aria-pressed={candidate === locale}
          onClick={() => setLocale(candidate)}
          className={cn(
            "rounded px-2 py-1 text-xs font-medium transition-colors",
            candidate === locale
              ? "bg-ag-teal-700 text-white"
              : "text-ag-grey-600 hover:bg-ag-grey-100",
          )}
        >
          {LOCALE_LABEL[candidate] ?? candidate.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
