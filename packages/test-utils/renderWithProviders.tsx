import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { StoreProvider } from "@archetype/core";
import type { ReducersMapObject } from "@archetype/core";
import { DEFAULT_LOCALE, LocaleProvider } from "@archetype/i18n";

/**
 * Renders a component inside the SAME providers as production: the real StoreProvider
 * (tests mock the network with MSW, never the store) and LocaleProvider (default
 * locale). Each module passes its own `extraReducers`. Lives outside packages/shared so
 * the UI package never depends on @archetype/core.
 */
/** Dates render in UTC in tests, independent of the machine's zone. A test about another
 * zone renders its own <LocaleProvider>. */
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
