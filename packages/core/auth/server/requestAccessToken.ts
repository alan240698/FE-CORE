import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { openSealedToken } from "./sealedToken";
import { getSessionServerConfig } from "./sessionServerConfig";

/**
 * This request's access token from the sealed cookie, or `null`. Cached per request.
 * Internal to core: modules use `serverFetch()` and never hold the token.
 */
export const getRequestAccessToken = cache(async (): Promise<string | null> => {
  const config = getSessionServerConfig();
  if (config.cookieSecrets.length === 0) return null;

  const sealed = (await cookies()).get(config.accessCookieName)?.value;
  return sealed ? openSealedToken(sealed, config.cookieSecrets) : null;
});
