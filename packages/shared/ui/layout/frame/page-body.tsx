import type { ReactNode } from "react";
import { Box } from "../../atoms/box";
import { Typography } from "../../atoms/typography";

export interface PageBodyProps {
  /** The page heading. */
  title?: ReactNode;
  /** A muted line under the title. */
  subtitle?: ReactNode;
  children?: ReactNode;
}

function renderPageHeader(title?: ReactNode, subtitle?: ReactNode) {
  if (!title && !subtitle) return null;

  return (
    <Box className="flex flex-col gap-1">
      {Boolean(title) && (
        <Typography as="h1" size="xl" weight="semibold">
          {title}
        </Typography>
      )}

      {Boolean(subtitle) && (
        <Typography size="sm" tone="muted">
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

/**
 * The scrolling area of a page, using the main surface background
 * and page padding without a card wrapper.
 */
export function PageBody({ title, subtitle, children }: PageBodyProps) {
  return (
    <Box className="min-h-0 flex-1 overflow-y-auto bg-surface-main px-2 py-4 md:px-6 md:py-6">
      <Box className="flex w-full flex-col gap-6">
        {renderPageHeader(title, subtitle)}
        {children}
      </Box>
    </Box>
  );
}
