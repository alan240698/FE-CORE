import type { ReactNode } from "react";
import { Box } from "../../atoms/box";
import { Typography } from "../../atoms/typography";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). `title`/
// `subtitle` are page content supplied by the caller, not UI chrome text, so no i18n
// prop is needed in this component itself.

export interface PageBodyProps {
  /** The page heading. */
  title?: ReactNode;
  /** A muted line under the title. */
  subtitle?: ReactNode;
  children?: ReactNode;
}

/** The scrolling area of a page: on the white background with the page's padding, no card around it. */
export function PageBody({ title, subtitle, children }: PageBodyProps) {
  return (
    <Box className="min-h-0 flex-1 overflow-y-auto bg-surface-main px-2 py-4 md:px-6 md:py-6">
      <Box className="flex w-full flex-col gap-6">
        {title || subtitle ? (
          <Box className="flex flex-col gap-1">
            {title ? (
              <Typography as="h1" size="xl" weight="semibold">
                {title}
              </Typography>
            ) : null}
            {subtitle ? (
              <Typography size="sm" tone="muted">
                {subtitle}
              </Typography>
            ) : null}
          </Box>
        ) : null}
        {children}
      </Box>
    </Box>
  );
}
