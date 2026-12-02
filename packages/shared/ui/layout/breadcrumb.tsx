import { ChevronLeft, ChevronRight } from "lucide-react";
import { Box } from "../atoms/box";
import { Button } from "../atoms/button";
import { Typography } from "../atoms/typography";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). No "use client" -
// purely presentational (onBack/onForward/onSelect are callback props, not state of
// its own) - see .claude/rules/components-and-hooks.md #1. Every visible
// string is a required prop, no English default (.claude/rules/general.md #3).

export interface BreadcrumbItem {
  /** A stable identity for this crumb, used as its React key instead of the
   * (possibly non-unique) `label` - falls back to `label` only when the caller has
   * no better id (.claude/rules/components-and-hooks.md #8). */
  id?: string;
  label: string;
  /** A crumb with a handler is a link; the last crumb is the current place and usually has none. */
  onSelect?: () => void;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  ariaLabel: string;
  backLabel: string;
  forwardLabel: string;
  /** Back and forward buttons are shown when their handler is given. */
  onBack?: () => void;
  onForward?: () => void;
  canGoBack?: boolean;
  canGoForward?: boolean;
}

/** Back/forward, then the path to the current place. */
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
  return (
    <Box className="flex h-10 shrink-0 items-center gap-1 rounded-frame border border-line bg-surface-main pl-1.5 pr-3 shadow-float">
      {onBack ? (
        <Button
          variant="ghost"
          iconOnly
          icon={<ChevronLeft />}
          aria-label={backLabel}
          disabled={!canGoBack}
          className="h-7 w-7 text-neutral-500"
          onClick={onBack}
        />
      ) : null}
      {onForward ? (
        <Button
          variant="ghost"
          iconOnly
          icon={<ChevronRight />}
          aria-label={forwardLabel}
          disabled={!canGoForward}
          className="h-7 w-7 text-neutral-500"
          onClick={onForward}
        />
      ) : null}
      <Box as="nav" aria-label={ariaLabel} className="ml-2 flex min-w-0 items-center gap-1">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <Box
              key={item.id ?? `${item.label}-${i}`}
              as="span"
              className="flex min-w-0 items-center gap-1"
            >
              {i > 0 ? (
                <Typography as="span" size="sm" tone="muted">
                  /
                </Typography>
              ) : null}
              {item.onSelect ? (
                <Button
                  variant="ghost"
                  className="h-6 px-1 font-normal text-neutral-500"
                  onClick={item.onSelect}
                >
                  {item.label}
                </Button>
              ) : (
                <Typography
                  as="span"
                  size="sm"
                  tone={last ? "default" : "muted"}
                  weight={last ? "medium" : "normal"}
                  truncate
                  aria-current={last ? "page" : undefined}
                >
                  {item.label}
                </Typography>
              )}
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}
