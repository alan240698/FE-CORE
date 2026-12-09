import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Box } from "../atoms/box";
import { Button } from "../atoms/button";
import { Typography } from "../atoms/typography";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const BREADCRUMB_STYLES = {
  container:
    "flex h-10 shrink-0 items-center gap-1 rounded-frame border border-line bg-surface-main pl-1.5 pr-3 shadow-float",
  navigation: "ml-2 flex min-w-0",
  list: "flex min-w-0 items-center gap-1",
  item: "flex min-w-0 items-center gap-1",
  navigationButton: "h-7 w-7 text-neutral-500",
  linkButton: "h-6 min-w-0 px-1 font-normal text-neutral-500",
  linkLabel: "truncate",
} as const;

const BREADCRUMB_SEPARATOR = "/";

const BREADCRUMB_BUTTON_VARIANT = "ghost" as const;

const BREADCRUMB_SIZE = "sm" as const;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface BreadcrumbItem {
  /** A stable identity for this crumb, used as its React key. */
  id?: string;
  label: string;
  /** A crumb with a handler is a link; the last crumb is usually the current place. */
  onSelect?: () => void;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  ariaLabel: string;
  backLabel: string;
  forwardLabel: string;
  onBack?: () => void;
  onForward?: () => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
}

interface NavigationButtonConfig {
  onClick?: () => void;
  label: string;
  icon: ReactNode;
  disabled: boolean;
}

interface BreadcrumbItemConfig {
  item: BreadcrumbItem;
  index: number;
  isLast: boolean;
}

type AriaCurrent = "page" | undefined;

// -----------------------------------------------------------------------------
// Render helpers
// -----------------------------------------------------------------------------

function renderNavigationButton({ onClick, label, icon, disabled }: NavigationButtonConfig) {
  if (!onClick) return null;

  return (
    <Button
      variant={BREADCRUMB_BUTTON_VARIANT}
      iconOnly
      icon={icon}
      aria-label={label}
      disabled={disabled}
      className={BREADCRUMB_STYLES.navigationButton}
      onClick={onClick}
    />
  );
}

/** Decorative: the list already tells assistive tech where each crumb ends. */
function renderSeparator() {
  return (
    <Typography as="span" size={BREADCRUMB_SIZE} tone="muted" aria-hidden>
      {BREADCRUMB_SEPARATOR}
    </Typography>
  );
}

// Labels truncate, so each carries its full text as a tooltip.
function renderBreadcrumbLabel({ item, isLast }: Pick<BreadcrumbItemConfig, "item" | "isLast">) {
  // The last crumb is the current place whether or not it is also clickable.
  const ariaCurrent: AriaCurrent = isLast ? "page" : undefined;

  if (item.onSelect) {
    return (
      <Button
        variant={BREADCRUMB_BUTTON_VARIANT}
        title={item.label}
        aria-current={ariaCurrent}
        className={BREADCRUMB_STYLES.linkButton}
        onClick={item.onSelect}
      >
        <span className={BREADCRUMB_STYLES.linkLabel}>{item.label}</span>
      </Button>
    );
  }

  return (
    <Typography
      as="span"
      size={BREADCRUMB_SIZE}
      tone={isLast ? "default" : "muted"}
      weight={isLast ? "medium" : "normal"}
      truncate
      title={item.label}
      aria-current={ariaCurrent}
    >
      {item.label}
    </Typography>
  );
}

// Key falls back to the position: a crumb's place in the trail is its identity.
function renderBreadcrumbItem({ item, index, isLast }: BreadcrumbItemConfig) {
  return (
    <li key={item.id ?? `${index}-${item.label}`} className={BREADCRUMB_STYLES.item}>
      {index > 0 && renderSeparator()}
      {renderBreadcrumbLabel({ item, isLast })}
    </li>
  );
}

function renderBreadcrumbItems(items: BreadcrumbItem[]) {
  return items.map((item, index) =>
    renderBreadcrumbItem({
      item,
      index,
      isLast: index === items.length - 1,
    }),
  );
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/** Back/forward navigation, followed by the path to the current place. */
export function Breadcrumb({
  items,
  ariaLabel,
  backLabel,
  forwardLabel,
  onBack,
  onForward,
  canGoBack = true,
  canGoForward = true,
}: BreadcrumbProps) {
  const hasItems = items.length > 0;

  return (
    <Box className={BREADCRUMB_STYLES.container}>
      {renderNavigationButton({
        onClick: onBack,
        label: backLabel,
        icon: <ChevronLeft />,
        disabled: !canGoBack,
      })}

      {renderNavigationButton({
        onClick: onForward,
        label: forwardLabel,
        icon: <ChevronRight />,
        disabled: !canGoForward,
      })}

      {hasItems && (
        <Box as="nav" aria-label={ariaLabel} className={BREADCRUMB_STYLES.navigation}>
          <ol className={BREADCRUMB_STYLES.list}>{renderBreadcrumbItems(items)}</ol>
        </Box>
      )}
    </Box>
  );
}
