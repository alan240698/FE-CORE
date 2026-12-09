import { vi } from "vitest";
import type { Mock } from "vitest";

export interface BrowserNavigationMock {
  /** `window.location.replace` - e.g. leaving the sign-in page after signing in. */
  replace: Mock<(url: string | URL) => void>;
  /** `window.location.assign` - e.g. handing the browser to the SSO start route. */
  assign: Mock<(url: string | URL) => void>;
}

/**
 * Replaces `window.location` with a stand-in whose `replace`/`assign` are mocks, so a
 * test can assert where a full-page navigation WOULD go (jsdom can't navigate). Every
 * other property still reads the real location. Undo with `vi.unstubAllGlobals()`.
 */
export function mockBrowserNavigation(): BrowserNavigationMock {
  const real = window.location;
  const navigation: BrowserNavigationMock = { replace: vi.fn(), assign: vi.fn() };

  const standIn = {
    get href() {
      return real.href;
    },
    get origin() {
      return real.origin;
    },
    get protocol() {
      return real.protocol;
    },
    get host() {
      return real.host;
    },
    get hostname() {
      return real.hostname;
    },
    get port() {
      return real.port;
    },
    get pathname() {
      return real.pathname;
    },
    get search() {
      return real.search;
    },
    get hash() {
      return real.hash;
    },
    replace: navigation.replace,
    assign: navigation.assign,
    reload: vi.fn(),
    toString: () => real.href,
  };

  vi.stubGlobal("location", standIn);
  return navigation;
}
