"use client";

import type { ReactNode } from "react";
import { Box, LanguageSwitcher, Typography } from "@archetype/shared";
import { useShellMessages } from "../../messages/useShellMessages";
import { AUTH_STYLES } from "./authUi";

/** The sign-in pages' frame: a language switcher, the brand, and the page's panel,
 * centered - no workspace chrome (no session yet to show it for). */
export function AuthLayout({ children }: { children: ReactNode }) {
  const t = useShellMessages();

  return (
    <Box className={AUTH_STYLES.page}>
      <Box className={AUTH_STYLES.topBar}>
        <LanguageSwitcher ariaLabel={t.languageLabel} />
      </Box>

      <Box as="main" className={AUTH_STYLES.main}>
        <Box className={AUTH_STYLES.column}>
          <Box className={AUTH_STYLES.brand}>
            <Typography size="lg" weight="semibold">
              {t.brandName}
            </Typography>
            <Typography size="sm" tone="muted">
              {t.productName}
            </Typography>
          </Box>

          {children}
        </Box>
      </Box>
    </Box>
  );
}
