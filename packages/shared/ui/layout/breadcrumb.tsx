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
  navigation: "ml-2 flex min-w-0 items-center gap-1",
  item: "flex min-w-0 items-center gap-1",
  separator: "/",
  navigationButton: "h-7 w-7 text-neutral-500",
  linkButton: "h-6 px-1 font-normal text-neutral-500",
} as const;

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

function renderSeparator() {
  return (
    <Typography as="span" size={BREADCRUMB_SIZE} tone="muted">
      {BREADCRUMB_STYLES.separator}
    </Typography>
  );
}

function renderBreadcrumbLabel({ item, isLast }: Pick<BreadcrumbItemConfig, "item" | "isLast">) {
  if (item.onSelect) {
    return (
      <Button
        variant={BREADCRUMB_BUTTON_VARIANT}
        className={BREADCRUMB_STYLES.linkButton}
        onClick={item.onSelect}
      >
        {item.label}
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
      aria-current={isLast ? "page" : undefined}
    >
      {item.label}
    </Typography>
  );
}

function renderBreadcrumbItem({ item, index, isLast }: BreadcrumbItemConfig) {
  return (
    <Box key={item.id ?? `${item.label}-${index}`} as="span" className={BREADCRUMB_STYLES.item}>
      {index > 0 && renderSeparator()}
      {renderBreadcrumbLabel({ item, isLast })}
    </Box>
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
  const navigationButtons: NavigationButtonConfig[] = [
    {
      onClick: onBack,
      label: backLabel,
      icon: <ChevronLeft />,
      disabled: !canGoBack,
    },
    {
      onClick: onForward,
      label: forwardLabel,
      icon: <ChevronRight />,
      disabled: !canGoForward,
    },
  ];

  return (
    <Box className={BREADCRUMB_STYLES.container}>
      {navigationButtons.map((button, index) => (
        <Box key={index}>{renderNavigationButton(button)}</Box>
      ))}

      <Box as="nav" aria-label={ariaLabel} className={BREADCRUMB_STYLES.navigation}>
        {renderBreadcrumbItems(items)}
      </Box>
    </Box>
  );
}
