import type { ReactNode } from "react";
import { Avatar } from "../../atoms/avatar";
import { Box } from "../../atoms/box";
import { Typography } from "../../atoms/typography";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const ACCOUNT_STYLES = {
  container: "flex shrink-0 items-center gap-1 border-t border-neutral-200 p-2",
  information: "flex min-w-0 flex-1 flex-col pl-1",
} as const;

const ACCOUNT_AVATAR_SIZE = "sm" as const;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface SidebarAccountProps {
  name: string;
  /** A muted second line, such as the job title or team. */
  subtitle?: string;
  avatarSrc?: string;
  /** Buttons at the right edge (settings, sign out). */
  actions?: ReactNode;
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/** The signed-in person at the bottom of the sidebar. */
export function SidebarAccount({ name, subtitle, avatarSrc, actions }: SidebarAccountProps) {
  const hasSubtitle = Boolean(subtitle);
  // First character, not UTF-16 unit: an emoji or astral letter stays whole.
  const avatarFallback = Array.from(name.trim())[0] ?? "";

  return (
    <Box className={ACCOUNT_STYLES.container}>
      <Avatar src={avatarSrc} fallback={avatarFallback} size={ACCOUNT_AVATAR_SIZE} />

      <Box as="span" className={ACCOUNT_STYLES.information}>
        <Typography as="span" size="sm" weight="medium" truncate title={name}>
          {name}
        </Typography>

        {hasSubtitle && (
          <Typography as="span" size="xs" tone="muted" truncate title={subtitle}>
            {subtitle}
          </Typography>
        )}
      </Box>

      {actions}
    </Box>
  );
}
