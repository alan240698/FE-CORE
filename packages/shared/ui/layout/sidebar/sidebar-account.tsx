import type { ReactNode } from "react";
import { Avatar } from "../../atoms/avatar";
import { Box } from "../../atoms/box";
import { Typography } from "../../atoms/typography";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). Purely data-
// driven (name/subtitle are real user data, not UI chrome text), no i18n needed here.

export interface SidebarAccountProps {
  name: string;
  /** A muted second line, such as the job title or team. */
  subtitle?: string;
  avatarSrc?: string;
  /** Buttons at the right edge (settings, sign out). */
  actions?: ReactNode;
}

/** The signed-in person at the bottom of the sidebar. */
export function SidebarAccount({ name, subtitle, avatarSrc, actions }: SidebarAccountProps) {
  return (
    <Box className="flex shrink-0 items-center gap-1 border-t border-neutral-200 p-2">
      <Avatar src={avatarSrc} fallback={name.charAt(0)} size="sm" />
      <Box as="span" className="flex min-w-0 flex-1 flex-col pl-1">
        <Typography as="span" size="sm" weight="medium" truncate>
          {name}
        </Typography>
        {subtitle ? (
          <Typography as="span" size="xs" tone="muted" truncate>
            {subtitle}
          </Typography>
        ) : null}
      </Box>
      {actions}
    </Box>
  );
}
