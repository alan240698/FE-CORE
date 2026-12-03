"use client";

import { ChevronDown, ChevronRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Badge } from "../../atoms/badge";
import { Box } from "../../atoms/box";
import { cn } from "../../utils/cn";
import { Divider } from "../../atoms/divider";
import { Typography } from "../../atoms/typography";
import { useStoredFlag } from "../../../hooks/useStoredFlag";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01), with ONE
// deliberate simplification: the template's own ShellSidebar also supports an
// `item.href` row rendered through `next/link`, but its own real usage (LayoutDemo.tsx)
// never actually drives it that way - every row goes through `item.onSelect`. Since
// this package stays Next.js-free (.claude/rules/architecture.md #4), the `href`/
// `next/link` branch is dropped entirely rather than solved with a `linkComponent`
// injection prop that would have 0 real caller. Every row here is an `onSelect`
// button (plain navigation, e.g. a cross-zone `window.location` jump or a same-zone
// router.push, is the caller's job - see apps/*/app/providers.tsx).

export interface ShellSidebarItem {
  /** A stable identity for this row, used as its React key instead of the (possibly
   * non-unique, e.g. 2 recent pages that happen to share a label) `label` - falls
   * back to `label` only when the caller genuinely has no better id. */
  id?: string;
  label: string;
  /** No route: the row is a button and calls this instead of navigating. */
  onSelect?: () => void;
  icon?: ReactNode;
  /** A second, muted line under the label (the page a recent item belongs to). */
  caption?: string;
  /** Optional count badge shown at the right edge of the item (hidden when 0 or undefined). */
  badge?: number;
  active?: boolean;
  disabled?: boolean;
  /** A group that starts open although it holds no active page; the user can still close it. */
  defaultOpen?: boolean;
  /** Pages under this entry: the entry opens and closes them, shown indented on a guide line. */
  children?: ShellSidebarItem[];
  /** Draw the trace to the active child in the brand colours blending into one another instead of black. */
  brandTrace?: boolean;
}

export interface ShellSidebarSection {
  /** The level the pages belong to, such as "Pinned"; empty for entries that belong to no level. */
  label: string;
  /** A link up to the level above, shown over the heading. */
  back?: ShellSidebarItem;
  items: ShellSidebarItem[];
}

export interface ShellSidebarProps {
  ariaLabel: string;
  sections: ShellSidebarSection[];
  className?: string;
  /** Icon-rail mode: labels hidden, tooltips via title. */
  collapsed?: boolean;
  /** Remount key for the context-enter animation. */
  contextKey?: string;
}

const GROUP_STORAGE_PREFIX = "archetype.sidebar.group.";

// Branch geometry: a trunk down the left, each child reached by a rounded elbow; the elbow to the current child is drawn dark.
const BRANCH_RADIUS = 9;
const BRANCH_TRUNK = 14;
const BRANCH_INDENT = 28;
const GROUP_PADDING_PX = 12;
// Before the rows are measured, the branches are drawn for rows of this height.
const FALLBACK_ROW_HEIGHT_PX = 32;

/** Icons are drawn at 15 px with a lighter stroke and softer grey tones. */
const ICON_CLASS = "shrink-0 [&_svg]:size-[15px] [&_svg]:stroke-[1.5] transition-colors";

type RowIconState = "disabled" | "active" | "default";

/** A clean lookup keyed by the row's own state, instead of an if/else-if chain
 * (.claude/rules/components-and-hooks.md #11). `disabled` and `active` are mutually
 * exclusive by construction (see `rowIconState` below), so this never needs a 4th case. */
const ROW_ICON_TONE: Record<RowIconState, string> = {
  disabled: "text-neutral-300",
  active: "text-neutral-900",
  default: "text-neutral-400 group-hover:text-neutral-600",
};

function rowIconState(item: Pick<ShellSidebarItem, "disabled" | "active">): RowIconState {
  if (item.disabled) return "disabled";
  if (item.active) return "active";
  return "default";
}

/** A stable React key for a row (.claude/rules/components-and-hooks.md #8: a real id
 * from the data, never the array index) - `item.id` when the caller supplied one,
 * `item.label` otherwise (acceptable fallback only for callers with no better id). */
function rowKey(item: Pick<ShellSidebarItem, "id" | "label">): string {
  return item.id ?? item.label;
}

/** Turns a bare `LucideIcon` into the `ReactNode` a `ShellSidebarItem.icon` wants.
 * `ShellSidebar` already sizes/colours every row's icon itself via `ICON_CLASS`'s
 * `[&_svg]:...` rules (real CSS, which wins over an SVG's own size/strokeWidth
 * presentation attributes), so this only renders the icon, not styles it. Shared by
 * every caller that builds `ShellSidebarItem`s from its own `LucideIcon` data
 * (SidebarPinned, SidebarRecents) instead of each repeating the same wrapper. */
export function renderShellSidebarIcon(Icon: LucideIcon | undefined): ReactNode {
  return Icon ? <Icon aria-hidden /> : undefined;
}

export function ShellSidebar({
  ariaLabel,
  sections,
  className,
  collapsed = false,
  contextKey,
}: ShellSidebarProps) {
  const merged = mergeUnlabeled(sections);

  return (
    <nav
      aria-label={ariaLabel}
      data-collapsed={collapsed || undefined}
      className={cn(
        "relative motion-context-enter",
        collapsed ? "space-y-2" : "space-y-3.5",
        className,
      )}
      key={contextKey}
    >
      {merged.map((section, index) => (
        <div
          key={section.label || `section-${index}`}
          className={collapsed ? "space-y-2" : "space-y-3.5"}
        >
          {index > 0 ? (
            <div className={cn("pt-0.5", collapsed ? "px-2" : "px-1")}>
              <Divider className={cn("border-neutral-200/80", collapsed && "mx-auto w-5")} />
            </div>
          ) : null}
          <SidebarSection section={section} collapsed={collapsed} />
        </div>
      ))}
    </nav>
  );
}

/** Neighbouring sections without a heading are one list: the entry pages that stay visible at the top. */
function mergeUnlabeled(sections: ShellSidebarSection[]): ShellSidebarSection[] {
  const merged: ShellSidebarSection[] = [];
  for (const section of sections) {
    const previous = merged[merged.length - 1];
    if (previous && !previous.label.trim() && !section.label.trim()) {
      merged[merged.length - 1] = { label: "", items: [...previous.items, ...section.items] };
    } else {
      merged.push(section);
    }
  }
  return merged;
}

function SidebarSection({
  section,
  collapsed,
}: {
  section: ShellSidebarSection;
  collapsed: boolean;
}) {
  const showHeading = Boolean(section.label.trim()) && !collapsed;

  return (
    <Box as="section">
      {section.back ? (
        <ul className="mb-1 flex flex-col gap-0.5">
          <SidebarRow item={section.back} collapsed={collapsed} />
        </ul>
      ) : null}
      {showHeading ? (
        <Typography as="h2" size="xs" tone="muted" truncate className="motion-label mb-2 px-2">
          {section.label}
        </Typography>
      ) : null}
      <ul className={cn("flex flex-col", collapsed ? "gap-1" : "gap-0.5")}>
        {collapsed
          ? section.items
              .flatMap((item) => (item.children?.length ? item.children : [item]))
              .map((item) => <SidebarRow key={rowKey(item)} item={item} collapsed />)
          : section.items.map((item) =>
              item.children?.length ? (
                <SidebarGroup key={rowKey(item)} item={item} />
              ) : (
                <SidebarRow key={rowKey(item)} item={item} />
              ),
            )}
      </ul>
    </Box>
  );
}

/** An entry with pages under it. It is open while it holds the current page; the user can pin others open. */
function SidebarGroup({ item }: { item: ShellSidebarItem }) {
  // Not a perf optimization (general.md #7) - `item.children ?? []` without this would
  // create a brand new empty array on every render even when `item.children` is
  // consistently undefined, making the measuring effect below think its real
  // dependency changed on every single render (caught by exhaustive-deps).
  const itemChildren = item.children;
  const children = useMemo(() => itemChildren ?? [], [itemChildren]);
  const [pinned, setPinned] = useStoredFlag(`${GROUP_STORAGE_PREFIX}${item.label}`);
  const hasActive = children.some((child) => child.active);
  // A manual toggle lasts while the "holds the current page" state stays the same.
  const [manual, setManual] = useState<{ forActive: boolean; open: boolean } | null>(null);
  const open =
    manual?.forActive === hasActive
      ? manual.open
      : hasActive || pinned || Boolean(item.defaultOpen);

  const toggle = () => {
    const next = !open;
    setManual({ forActive: hasActive, open: next });
    setPinned(next && !hasActive);
  };

  const Chevron = open ? ChevronDown : ChevronRight;
  const traceGradientId = useId();

  const list = useRef<HTMLUListElement>(null);
  const [middles, setMiddles] = useState<number[]>([]);
  const [bodyH, setBodyH] = useState(GROUP_PADDING_PX + children.length * FALLBACK_ROW_HEIGHT_PX);
  useLayoutEffect(() => {
    const el = list.current;
    if (!el) return;
    const measure = () => {
      const rows = Array.from(el.children) as HTMLElement[];
      const next = rows.map((row) => row.offsetTop + row.offsetHeight / 2);
      setMiddles((previous) =>
        previous.length === next.length && previous.every((value, index) => value === next[index])
          ? previous
          : next,
      );
      setBodyH(el.offsetHeight + GROUP_PADDING_PX / 2);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const row of Array.from(el.children)) observer.observe(row);
    let live = true;
    void document.fonts?.ready.then(() => live && measure());
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [children, open]);

  const r = BRANCH_RADIUS;
  const indent = BRANCH_INDENT;
  const trunk = BRANCH_TRUNK;
  const endX = indent - 2;
  const rowY = (k: number) =>
    middles[k] ?? GROUP_PADDING_PX / 2 + k * FALLBACK_ROW_HEIGHT_PX + FALLBACK_ROW_HEIGHT_PX / 2;
  const branchPath = (k: number) =>
    `M ${trunk} ${rowY(k) - r} A ${r} ${r} 0 0 0 ${trunk + r} ${rowY(k)} H ${endX}`;
  const reachPath = (k: number) =>
    `M ${trunk} 0 V ${rowY(k) - r} A ${r} ${r} 0 0 0 ${trunk + r} ${rowY(k)} H ${endX}`;
  const length = (k: number) => rowY(k) - r + (Math.PI * r) / 2 + (endX - trunk - r);

  return (
    <li>
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className={cn(
          "group flex w-full items-center gap-2.5 rounded-full px-3 py-2 text-left motion-colors hover:bg-neutral-100/70",
          hasActive && "text-neutral-900",
        )}
      >
        {item.icon ? (
          <span
            className={cn(
              ICON_CLASS,
              hasActive ? "text-neutral-900" : "text-neutral-400 group-hover:text-neutral-600",
            )}
            aria-hidden
          >
            {item.icon}
          </span>
        ) : null}
        <Typography
          as="span"
          variant="small"
          weight={hasActive ? "semibold" : "normal"}
          tone={hasActive ? "default" : "muted"}
          className="min-w-0 flex-1"
          truncate
        >
          {item.label}
        </Typography>
        <Chevron
          size={14}
          className={cn(
            "shrink-0 transition-colors",
            hasActive ? "text-neutral-700" : "text-neutral-400 group-hover:text-neutral-600",
          )}
          aria-hidden
        />
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-[220ms] ease-[cubic-bezier(0.23,1,0.32,1)]",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="relative box-border" style={{ height: open ? bodyH : 0 }}>
            <svg
              className={cn(
                "pointer-events-none absolute left-0 top-0 overflow-visible transition-opacity duration-200",
                open ? "opacity-100" : "opacity-0",
              )}
              width={indent}
              height={bodyH}
              aria-hidden="true"
            >
              {item.brandTrace ? (
                <defs>
                  {children.map((child, k) => (
                    <linearGradient
                      key={rowKey(child)}
                      id={`${traceGradientId}-${k}`}
                      gradientUnits="userSpaceOnUse"
                      x1={trunk}
                      y1="0"
                      x2={endX}
                      y2={rowY(k)}
                    >
                      <stop offset="0%" style={{ stopColor: "var(--color-brand-green)" }} />
                      <stop offset="55%" style={{ stopColor: "var(--color-brand-blue)" }} />
                      <stop offset="100%" style={{ stopColor: "var(--color-brand-sky)" }} />
                    </linearGradient>
                  ))}
                </defs>
              ) : null}
              <path
                className="fill-none stroke-neutral-200 stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]"
                d={`M ${trunk} 0 V ${rowY(children.length - 1) - r}`}
              />
              {children.map((child, k) => (
                <path
                  key={rowKey(child)}
                  className="fill-none stroke-neutral-200 stroke-[1.5] [stroke-linecap:round] [stroke-linejoin:round]"
                  d={branchPath(k)}
                />
              ))}
              {children.map((child, k) => (
                <path
                  key={`reach-${rowKey(child)}`}
                  className={cn(
                    "fill-none [stroke-linecap:round] [stroke-linejoin:round] transition-[stroke-dashoffset] duration-350 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                    item.brandTrace ? "stroke-[2.5]" : "stroke-[1.5] stroke-neutral-900",
                  )}
                  d={reachPath(k)}
                  style={{
                    ...(item.brandTrace && { stroke: `url(#${traceGradientId}-${k})` }),
                    strokeDasharray: length(k),
                    strokeDashoffset: child.active ? 0 : length(k),
                  }}
                />
              ))}
            </svg>
            <ul
              ref={list}
              className={cn(
                "relative flex flex-col pb-1.5 pt-1.5 transition-opacity duration-[140ms] ease-[cubic-bezier(0.4,0,0.2,1)]",
                open ? "opacity-100" : "opacity-0",
              )}
              aria-label={item.label}
              inert={!open}
            >
              {children.map((child) => (
                <SidebarRow
                  key={`${rowKey(item)}-${rowKey(child)}`}
                  item={child}
                  indentPx={indent}
                />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </li>
  );
}

function SidebarRow({
  item,
  collapsed = false,
  indentPx,
}: {
  item: ShellSidebarItem;
  collapsed?: boolean;
  indentPx?: number;
}) {
  const content = (
    <>
      {item.icon ? (
        <span className={cn(ICON_CLASS, ROW_ICON_TONE[rowIconState(item)])} aria-hidden>
          {item.icon}
        </span>
      ) : null}
      <span
        className={cn(
          "flex min-w-0 flex-1 flex-col motion-label",
          collapsed && "pointer-events-none max-w-0 translate-x-[-4px] overflow-hidden opacity-0",
        )}
      >
        <Typography
          as="span"
          variant="small"
          weight={item.active ? "semibold" : "normal"}
          tone={item.active && !item.disabled ? "default" : "muted"}
          truncate
        >
          {item.label}
        </Typography>
        {item.caption && !collapsed ? (
          <Typography as="span" size="xs" tone="muted" truncate>
            {item.caption}
          </Typography>
        ) : null}
      </span>
      {item.badge !== undefined && item.badge > 0 && !collapsed ? (
        <Badge size="sm" className="ml-auto shrink-0 rounded-full px-1.5 py-0">
          {item.badge}
        </Badge>
      ) : null}
    </>
  );

  const rowClass = cn(
    "group relative flex items-center motion-colors rounded-full",
    collapsed
      ? "mx-auto h-8 w-8 justify-center p-0"
      : item.caption
        ? "gap-2 px-4 py-2"
        : "gap-2 px-3 py-2",
    !item.disabled && "hover:bg-neutral-100/70",
    item.active && "bg-neutral-100 hover:bg-neutral-100",
    item.disabled && "cursor-not-allowed",
  );

  return (
    <li style={indentPx ? { paddingLeft: `${indentPx}px` } : undefined}>
      {item.onSelect ? (
        <button
          type="button"
          title={collapsed ? item.label : undefined}
          aria-current={item.active ? "page" : undefined}
          aria-disabled={item.disabled ?? false}
          disabled={item.disabled}
          onClick={item.disabled ? undefined : item.onSelect}
          className={cn(rowClass, !collapsed && "w-full", "text-left")}
        >
          {content}
        </button>
      ) : (
        <span
          title={collapsed ? item.label : undefined}
          className={rowClass}
          aria-current={item.active ? "page" : undefined}
        >
          {content}
        </span>
      )}
    </li>
  );
}
