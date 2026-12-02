"use client";

import { Bell } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Box } from "../atoms/box";
import { Button } from "../atoms/button";
import { cn } from "../utils/cn";
import { Typography } from "../atoms/typography";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). Every visible
// string is a required prop, no English default (.claude/rules/general.md #3).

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
  /** Accessible label of the bell given the unread count. */
  unreadAriaLabel: (count: number) => string;
  markAllReadLabel: string;
  unreadDotLabel: string;
}

export interface NotificationsMenuProps {
  items: NotificationItem[];
  labels: NotificationsMenuLabels;
  /** Called when a notification is pressed; it is marked as read and the list closes. */
  onSelect?: (item: NotificationItem) => void;
  /** Called with the ids read in this menu, so the app can save them. `items` itself
   * is NOT expected to flip its own `unread` flags in response - this component keeps
   * its own local `read` list (which persists for as long as this component itself
   * stays mounted, in practice the whole session) and layers it on top of
   * `item.unread`, so the caller does not need to re-render with updated `items` just
   * to make the dot disappear. If the caller refreshes `items` from the server
   * independently, an item already in the local `read` list still reads as read even
   * if the fresh data says `unread: true` again - `onRead` is the caller's one chance
   * to persist that server-side and avoid the two getting out of sync. */
  onRead?: (ids: string[]) => void;
}

const MAX_SHOWN = 99;
const PANEL_GAP = 4;
const VIEWPORT_MARGIN = 8;
/** 24rem, the same as the panel's `w-[min(24rem,…)]`. */
const PANEL_WIDTH = 384;

/** The bell with a count of unread notifications, and the list it opens. */
export function NotificationsMenu({ items, labels, onSelect, onRead }: NotificationsMenuProps) {
  const [open, setOpen] = useState(false);
  const [read, setRead] = useState<string[]>([]);
  const anchorRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; right: number } | null>(null);

  // A global (document-level) listener, not one scoped to the panel's own onKeyDown -
  // matches menu.tsx's own Escape handling. The panel-scoped version only fired when
  // focus was already somewhere inside the panel; clicking the bell doesn't always
  // move focus there (e.g. Safari/Firefox-mac don't focus a <button> on click by
  // default), so Escape could silently do nothing - a real, reproducible regression
  // found during a manual keyboard-testing audit.
  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const rect = anchorRef.current?.getBoundingClientRect();
      if (!rect) return;
      const width = Math.min(PANEL_WIDTH, window.innerWidth - 2 * VIEWPORT_MARGIN);
      const right = Math.min(
        Math.max(VIEWPORT_MARGIN, window.innerWidth - rect.right),
        window.innerWidth - width - VIEWPORT_MARGIN,
      );
      setPosition({ top: rect.bottom + PANEL_GAP, right });
    };
    update();
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("resize", update);
      setPosition(null);
    };
  }, [open]);

  const isUnread = (item: NotificationItem) => item.unread && !read.includes(item.id);
  const unreadCount = items.filter(isUnread).length;
  const markRead = (ids: string[]) => {
    setRead((current) => [...new Set([...current, ...ids])]);
    onRead?.(ids);
  };

  return (
    <Box ref={anchorRef} className="relative shrink-0">
      {unreadCount > 0 ? (
        <Button
          variant="outline"
          icon={<Bell />}
          aria-label={labels.unreadAriaLabel(unreadCount)}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cn(
            "gap-2 rounded-full pl-2.5 pr-1.5 text-neutral-700",
            open && "bg-neutral-100",
          )}
          onClick={() => setOpen((v) => !v)}
        >
          <Typography
            as="span"
            size="xs"
            weight="semibold"
            aria-hidden
            className="flex h-5 min-w-5 items-center justify-center rounded-full bg-error px-1 text-on-accent"
          >
            {unreadCount > MAX_SHOWN ? `${MAX_SHOWN}+` : unreadCount}
          </Typography>
        </Button>
      ) : (
        <Button
          variant="ghost"
          iconOnly
          icon={<Bell />}
          aria-label={labels.bellLabel}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cn("rounded-full text-neutral-500", open && "bg-neutral-100 text-neutral-900")}
          onClick={() => setOpen((v) => !v)}
        />
      )}

      {open ? (
        <>
          <Box className="fixed inset-0 z-40" aria-hidden onClick={() => setOpen(false)} />
          <Box
            ref={panelRef}
            role="dialog"
            aria-label={labels.dialogLabel}
            tabIndex={-1}
            style={{
              top: position?.top ?? 0,
              right: position?.right ?? VIEWPORT_MARGIN,
              visibility: position ? "visible" : "hidden",
            }}
            className="fixed z-50 flex max-h-[70vh] w-[min(24rem,calc(100vw-1rem))] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-surface-card shadow-xl focus:outline-none"
          >
            <Box className="flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-2">
              <Typography as="span" size="sm" weight="semibold">
                {labels.dialogLabel}
              </Typography>
              <Button
                variant="ghost"
                disabled={unreadCount === 0}
                className="h-7 rounded-lg px-2 font-normal text-neutral-600"
                onClick={() => markRead(items.filter(isUnread).map((item) => item.id))}
              >
                {labels.markAllReadLabel}
              </Button>
            </Box>
            <Box as="ul" className="min-h-0 flex-1 overflow-y-auto p-1.5">
              {items.map((item) => {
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
                        setOpen(false);
                      }}
                    >
                      <Box
                        as="span"
                        aria-hidden
                        className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-neutral-100"
                      >
                        <Icon size={16} strokeWidth={1.75} className="text-neutral-500" />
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
                        <Typography as="span" size="xs" tone="muted">
                          {item.body}
                        </Typography>
                      </Box>
                      {unread ? (
                        <Box
                          as="span"
                          aria-label={labels.unreadDotLabel}
                          className="mt-2 h-2 w-2 shrink-0 rounded-full bg-error"
                        />
                      ) : null}
                    </Button>
                  </Box>
                );
              })}
            </Box>
          </Box>
        </>
      ) : null}
    </Box>
  );
}
