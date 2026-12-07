import { LoaderCircle } from "lucide-react";
import { Box, Typography } from "@archetype/shared";
import { AUTH_STYLES } from "./authUi";

/** A failure the user must notice - announced immediately (`role="alert"`). */
export function AuthAlert({ message }: { message: string }) {
  return (
    <Box role="alert" className={AUTH_STYLES.alert}>
      <Typography size="sm" tone="error">
        {message}
      </Typography>
    </Box>
  );
}

/** Work in progress (checking the session, signing in) - announced politely
 * (`role="status"`). The spinner animates a wrapper, not the `<svg>` itself (an svg
 * isn't reliably GPU-animated across browsers). */
export function AuthStatus({ message }: { message: string }) {
  return (
    <Box role="status" className={AUTH_STYLES.status}>
      <Box as="span" aria-hidden className={AUTH_STYLES.spinner}>
        <LoaderCircle size={16} />
      </Box>
      <Typography size="sm" tone="muted">
        {message}
      </Typography>
    </Box>
  );
}
