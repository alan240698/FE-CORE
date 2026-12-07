import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { StoreProvider } from "@archetype/core";
import type { ReducersMapObject } from "@archetype/core";
import { DEFAULT_LOCALE, LocaleProvider } from "@archetype/i18n";

/**
 * Shared test helper for every module's component tests - wraps the component under
 * test with the SAME StoreProvider used in production (real configureStore + real
 * reducers, not a mocked store), per the project's own testing convention: RTK Query
 * must be tested with MSW intercepting the network, never with a mocked Redux store
 * (see nguyen-tac-code-fe-va-tai-lieu-cho-ai.md section 3.3). Also wraps with
 * LocaleProvider (always DEFAULT_LOCALE - no test has needed a non-default locale yet;
 * a test that genuinely needs one renders its own <LocaleProvider> around whatever it
 * needs directly instead of this helper growing a locale parameter ahead of that need)
 * so any component calling @archetype/i18n's useLocale() - every real app component
 * does, see apps/shell/app/components/Nav.tsx - doesn't throw when rendered in a test.
 *
 * Lives in its OWN package (not packages/shared, which is pure UI) specifically so a
 * UI-only consumer of packages/shared never has to pull in @archetype/core - see
 * audit-nextjs-core-principal-architect-2026-11-26.md, finding CORE-5.
 *
 * Each module passes its OWN extraReducers - this file never hardcodes any module's
 * reducer, keeping it genuinely reusable across modules (open/closed, same principle
 * as packages/core/store/Provider.tsx).
 */
/** Every test renders dates in UTC, so assertions don't depend on the machine's zone
 * or the org default. A test about another zone renders its own <LocaleProvider>. */
export const TEST_TIME_ZONE = "UTC";

export function renderWithProviders<TExtra extends ReducersMapObject>(
  ui: ReactElement,
  extraReducers?: TExtra,
) {
  return render(
    <LocaleProvider initialLocale={DEFAULT_LOCALE} initialTimeZone={TEST_TIME_ZONE}>
      <StoreProvider extraReducers={extraReducers}>{ui}</StoreProvider>
    </LocaleProvider>,
  );
}
