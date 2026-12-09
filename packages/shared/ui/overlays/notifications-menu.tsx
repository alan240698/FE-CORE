"use client";

import { Bell } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Box } from "../atoms/box";
import { Button } from "../atoms/button";
import { Typography } from "../atoms/typography";
import { cn } from "../utils/cn";
import { uiOverlayPanel } from "../utils/ui-surface";
import { useModalDialog } from "./use-modal-dialog";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface NotificationItem {
  id: string;
  icon: LucideIcon;
  title: string;
  body: string;
  /** Already worded for display, such as "2m ago". */
  time: string;
  unread: boolean;
}

export interface NotificationsMenuLabels {
  dialogLabel: string;
  /** Accessible label of the bell when there are no unread notifications. */
  bellLabel: string;
  /** Accessible label of the bell given the unread count; also announced when it changes. */
  unreadAriaLabel: (count: number) => string;
  markAllReadLabel: string;
  /** Screen-reader text for an unread notification's dot. */
  unreadDotLabel: string;
  /** Optional empty state message. */
  emptyLabel?: string;
}

export interface NotificationsMenuProps {
  items: NotificationItem[];
  labels: NotificationsMenuLabels;
  /** Called when a notification is pressed; it is marked as read and the list closes. */
  onSelect?: (item: NotificationItem) => void;
  /** Called with IDs newly marked as read in this menu. */
  onRead?: (ids: string[]) => void;
}

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

/** Above this the badge shows "99+". */
const MAX_SHOWN = 99;
const PANEL_GAP = 4;
const VIEWPORT_MARGIN = 8;
const PANEL_WIDTH = 384;
const ITEM_ICON_SIZE = 16;

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/**
 * Bell trigger and modal notification panel (WAI-ARIA dialog pattern, not a menu: the
 * panel holds a header action and rich entries). Tracks read state locally; the caller
 * persists it via onRead.
 */
export function NotificationsMenu({ items, labels, onSelect, onRead }: NotificationsMenuProps) {
  const [open, setOpen] = useState(false);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [position, setPosition] = useState<{
    top: number;
    right: number;
  } | null>(null);

  const panelId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // ---------------------------------------------------------------------------
  // Read state
  // ---------------------------------------------------------------------------

  const isUnread = (item: NotificationItem) => item.unread && !readIds.has(item.id);

  const unreadIds = items.filter(isUnread).map((item) => item.id);
  const unreadCount = unreadIds.length;
  const hasUnread = unreadCount > 0;

  const markRead = (ids: string[]) => {
    const nextIds = [...new Set(ids)].filter((id) => unreadIds.includes(id));

    if (nextIds.length === 0) return;

    setReadIds((current) => new Set([...current, ...nextIds]));

    onRead?.(nextIds);
  };

  // ---------------------------------------------------------------------------
  // Open / close
  // ---------------------------------------------------------------------------

  const closeMenu = () => setOpen(false);

  // Trap, inert page, scroll lock; focus returns to the bell on close.
  useModalDialog(panelRef, { active: open, returnFocusRef: triggerRef });

  const handlePanelKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;

    // Marked handled: an enclosing drawer must not close on the same press.
    event.preventDefault();
    closeMenu();
  };

  // ---------------------------------------------------------------------------
  // Panel positioning
  // ---------------------------------------------------------------------------

  useLayoutEffect(() => {
    if (!open) {
      setPosition(null);
      return;
    }

    const updatePosition = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;

      const viewportWidth = window.innerWidth;
      const panelWidth = Math.min(PANEL_WIDTH, Math.max(0, viewportWidth - VIEWPORT_MARGIN * 2));

      const right = Math.min(
        Math.max(VIEWPORT_MARGIN, viewportWidth - rect.right),
        viewportWidth - panelWidth - VIEWPORT_MARGIN,
      );

      const nextPosition = {
        top: rect.bottom + PANEL_GAP,
        right,
      };

      setPosition((current) => {
        if (current?.top === nextPosition.top && current?.right === nextPosition.right) {
          return current;
        }

        return nextPosition;
      });
    };

    updatePosition();

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  const displayedCount = unreadCount > MAX_SHOWN ? `${MAX_SHOWN}+` : unreadCount;

  return (
    <Box className="relative shrink-0">
      {/* One element whatever the count: swapping buttons would drop focus from the bell. */}
      <Button
        ref={triggerRef}
        variant={hasUnread ? "outline" : "ghost"}
        icon={<Bell />}
        {...(hasUnread
          ? { iconOnly: false as const, "aria-label": labels.unreadAriaLabel(unreadCount) }
          : { iconOnly: true as const, "aria-label": labels.bellLabel })}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className={
          hasUnread
            ? cn("gap-2 rounded-full pl-2.5 pr-1.5 text-neutral-700", open && "bg-neutral-100")
            : cn("rounded-full text-neutral-500", open && "bg-neutral-100 text-neutral-900")
        }
        onClick={() => setOpen((current) => !current)}
      >
        {hasUnread ? (
          <Typography
            as="span"
            size="xs"
            weight="semibold"
            aria-hidden="true"
            className="flex h-5 min-w-5 items-center justify-center rounded-full bg-error px-1 text-on-accent"
          >
            {displayedCount}
          </Typography>
        ) : null}
      </Button>

      {/* Announces a changed unread count; the bell's label only reads on focus. */}
      <span role="status" className="sr-only">
        {hasUnread ? labels.unreadAriaLabel(unreadCount) : null}
      </span>

      {open ? (
        <>
          <Box className="fixed inset-0 z-40" aria-hidden="true" onClick={closeMenu} />

          <Box
            id={panelId}
            ref={panelRef}
            role="dialog"
            aria-label={labels.dialogLabel}
            aria-modal="true"
            tabIndex={-1}
            style={{
              top: position?.top ?? 0,
              right: position?.right ?? VIEWPORT_MARGIN,
              visibility: position ? "visible" : "hidden",
            }}
            className={cn(
              uiOverlayPanel,
              "fixed z-50 flex max-h-[70vh] w-[min(24rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-xl border focus:outline-none",
            )}
            onKeyDown={handlePanelKeyDown}
          >
            <Box className="flex shrink-0 items-center justify-between gap-2 border-b border-neutral-200 px-4 py-2">
              <Typography as="span" size="sm" weight="semibold" truncate>
                {labels.dialogLabel}
              </Typography>

              <Button
                variant="ghost"
                disabled={!hasUnread}
                className="h-7 shrink-0 rounded-lg px-2 font-normal text-neutral-600"
                onClick={() => markRead(unreadIds)}
              >
                {labels.markAllReadLabel}
              </Button>
            </Box>

            <Box
              as="ul"
              aria-label={labels.dialogLabel}
              className="min-h-0 flex-1 overflow-y-auto p-1.5"
            >
              {items.length === 0 ? (
                labels.emptyLabel ? (
                  <Box as="li" className="list-none">
                    <Typography as="p" size="sm" tone="muted" className="px-4 py-8 text-center">
                      {labels.emptyLabel}
                    </Typography>
                  </Box>
                ) : null
              ) : (
                items.map((item) => {
                  const unread = isUnread(item);
                  const Icon = item.icon;

                  return (
                    <Box as="li" key={item.id}>
                      <Button
                        variant="ghost"
                        className={cn(
                          "h-auto w-full items-start justify-start gap-3 whitespace-normal rounded-lg px-2.5 py-2 text-left font-normal",
                          unread && "bg-neutral-50",
                        )}
                        onClick={() => {
                          markRead([item.id]);
                          onSelect?.(item);
                          closeMenu();
                        }}
                      >
                        <Box
                          as="span"
                          aria-hidden="true"
                          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100"
                        >
                          <Icon
                            size={ITEM_ICON_SIZE}
                            strokeWidth={1.75}
                            className="text-neutral-500"
                          />
                        </Box>

                        <Box as="span" className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <Box as="span" className="flex items-center justify-between gap-2">
                            <Typography
                              as="span"
                              size="sm"
                              weight={unread ? "semibold" : "medium"}
                              truncate
                            >
                              {item.title}
                            </Typography>

                            <Typography as="span" size="xs" tone="muted" className="shrink-0">
                              {item.time}
                            </Typography>
                          </Box>

                          <Typography as="span" size="xs" tone="muted" className="break-words">
                            {item.body}
                          </Typography>
                        </Box>

                        {unread ? (
                          <>
                            <Box
                              as="span"
                              aria-hidden="true"
                              className="mt-2 h-2 w-2 shrink-0 rounded-full bg-error"
                            />
                            {/* aria-label on a plain span is ignored: real text instead. */}
                            <span className="sr-only">{labels.unreadDotLabel}</span>
                          </>
                        ) : null}
                      </Button>
                    </Box>
                  );
                })
              )}
            </Box>
          </Box>
        </>
      ) : null}
    </Box>
  );
}
