"use client";

import { SUPPORTED_LOCALES, useLocale } from "@archetype/i18n";
import type { Locale } from "@archetype/i18n";
import { cn } from "../utils/cn";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const LOCALE_LABEL: Record<Locale, string> = {
  en: "EN",
  vi: "VI",
};

const SWITCHER_STYLES = {
  container: "flex gap-1",
  button: "rounded px-2 py-1 text-xs font-medium transition-colors",
  active: "bg-primary text-white",
  inactive: "text-neutral-600 hover:bg-neutral-100",
} as const;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface LanguageSwitcherProps {
  /** Accessible group label. */
  ariaLabel: string;
}

interface LocaleButtonProps {
  locale: Locale;
  activeLocale: Locale;
  onSelect: (locale: Locale) => void;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function getLocaleButtonClassName(isActive: boolean) {
  return cn(SWITCHER_STYLES.button, isActive ? SWITCHER_STYLES.active : SWITCHER_STYLES.inactive);
}

function renderLocaleButton({ locale, activeLocale, onSelect }: LocaleButtonProps) {
  const isActive = locale === activeLocale;

  return (
    <button
      key={locale}
      type="button"
      aria-pressed={isActive}
      onClick={() => onSelect(locale)}
      className={getLocaleButtonClassName(isActive)}
    >
      {LOCALE_LABEL[locale]}
    </button>
  );
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/**
 * Renders all supported locales dynamically.
 * Adding a locale to SUPPORTED_LOCALES requires a corresponding LOCALE_LABEL entry.
 */
export function LanguageSwitcher({ ariaLabel }: LanguageSwitcherProps) {
  const { locale, setLocale } = useLocale();

  return (
    <div role="group" aria-label={ariaLabel} className={SWITCHER_STYLES.container}>
      {SUPPORTED_LOCALES.map((candidate) =>
        renderLocaleButton({
          locale: candidate,
          activeLocale: locale,
          onSelect: setLocale,
        }),
      )}
    </div>
  );
}
