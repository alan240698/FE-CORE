import type { ReactNode } from "react";
import { Box, Typography } from "@archetype/shared";
import { AUTH_STYLES } from "./authUi";

export interface AuthPanelProps {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** The card every sign-in page renders into - presentational only. */
export function AuthPanel({ title, description, children, footer }: AuthPanelProps) {
  return (
    <Box as="section" aria-labelledby="auth-panel-title" className={AUTH_STYLES.panel}>
      <Box className={AUTH_STYLES.panelHeader}>
        <Typography as="h1" id="auth-panel-title" size="xl" weight="semibold">
          {title}
        </Typography>
        {description ? (
          <Typography size="sm" tone="muted">
            {description}
          </Typography>
        ) : null}
      </Box>

      {children}

      {footer ? <Box className={AUTH_STYLES.footer}>{footer}</Box> : null}
    </Box>
  );
}
