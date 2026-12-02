"use client";

import { ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Badge } from "../atoms/badge";
import { Box } from "../atoms/box";
import { Button } from "../atoms/button";
import { cn } from "../utils/cn";
import { PanelSearchField } from "./panel-search-field";
import { Typography } from "../atoms/typography";
import { DESKTOP_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { useFocusTrap } from "../../hooks/useFocusTrap";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). Every visible
// string is a required prop under `labels`, no English default
// (.claude/rules/general.md #3). The catalog data itself (`areas`) is supplied by the
// caller - archetype-frontend's own real catalog today is 1 area with 2 pages (Home,
// IT Ticket), not the many-area example the template ships with; the component's full
// 3-column/search/capability machinery is kept so adding a 3rd real page later needs
// no further change here.

export interface NewTabCapability {
  id: string;
  label: string;
  description: string;
}

export interface NewTabPage {
  id: string;
  label: string;
  description: string;
  icon?: LucideIcon;
  /** Pages of an area that share a group are listed under its heading. */
  group?: { id: string; label: string };
  /** Other words the page is found by. */
  keywords?: string[];
  /** Everything that can be done on the page; each one is also a search result. */
  actions?: string[];
  /** The main things the page is for; when there are none, the first actions stand for them. */
  capabilities?: NewTabCapability[];
  /** False for a page that is only planned: it is shown with a Planned badge and cannot be opened. Defaults to true. */
  available?: boolean;
  /** A short note next to the title, such as "New in this system". */
  note?: string;
}

export interface NewTabArea {
  id: string;
  label: string;
  description?: string;
  icon: LucideIcon;
  pages: NewTabPage[];
}

export interface NewTabDialogLabels {
  dialogAriaLabel: string;
  searchAriaLabel: string;
  searchPlaceholder: string;
  escapeHint: string;
  areasAriaLabel: string;
  pagesAriaLabel: string;
  noMatchesMessage: (query: string) => string;
  noPagesInAreaMessage: string;
  /** Shown instead of the whole 3-column/sheet layout when `areas` has nothing to
   * list yet (e.g. catalog data still loading) - explicit feedback rather than a
   * silently blank dialog. */
  noAreasMessage: string;
  pagesHeading: (count: number) => string;
  actionsHeading: (count: number) => string;
  plannedBadgeLabel: string;
  openInNewTabLabel: string;
  plannedLabel: string;
  keyCapabilitiesHeading: string;
  plannedCapabilitiesHeading: string;
  moreCapabilitiesLabel: (count: number) => string;
  viewAllActionsLabel: (count: number) => string;
  hideActionsLabel: string;
  backLabel: string;
  closeLabel: string;
  openAPageTitle: string;
  businessAreasHeading: string;
}

export interface NewTabDialogProps {
  areas: NewTabArea[];
  labels: NewTabDialogLabels;
  /** The page chosen first, usually the one open in the current tab; its area is the one shown. */
  initialPageId?: string;
  onOpen: (pageId: string) => void;
  onClose: () => void;
  /** Lists pages that are only planned, with their badge. */
  showPlanned?: boolean;
}

/** How many capabilities the preview shows before it says how many more there are. */
const CAPABILITIES_SHOWN = 4;
/** The most action results shown, so a broad query cannot flood the panel with loosely matching commands. */
const ACTIONS_SHOWN = 12;

interface PageResult {
  page: NewTabPage;
  area: NewTabArea;
  tier: 0 | 1 | 2 | 3;
}

interface ActionResult {
  page: NewTabPage;
  area: NewTabArea;
  actionName: string;
  tier: 0 | 1 | 2;
}

const isAvailable = (page: NewTabPage) => page.available !== false;

/** Ranks a page against a query by where the match lands: exact title, partial title, keyword, then description. */
function rankPage(page: NewTabPage, query: string, words: string[]): PageResult["tier"] | null {
  const title = page.label.toLowerCase();
  const keywordText = (page.keywords ?? []).join(" ").toLowerCase();
  const descText = page.description.toLowerCase();
  if (!words.every((word) => `${title} ${keywordText} ${descText}`.includes(word))) return null;
  if (title === query) return 0;
  if (title.includes(query)) return 1;
  if (words.every((word) => keywordText.includes(word))) return 2;
  return 3;
}

/** Ranks a single action name against a query, independent of the page it belongs to. */
function rankAction(
  actionName: string,
  query: string,
  words: string[],
): ActionResult["tier"] | null {
  const text = actionName.toLowerCase();
  if (!words.every((word) => text.includes(word))) return null;
  if (text === query) return 0;
  if (text.includes(query)) return 1;
  return 2;
}

function searchPages(areas: NewTabArea[], query: string, isListed: (page: NewTabPage) => boolean) {
  const normalized = query.trim().toLowerCase();
  const words = normalized.split(/\s+/).filter(Boolean);
  if (words.length === 0) return { pages: [] as PageResult[], actions: [] as ActionResult[] };

  const pages: PageResult[] = [];
  const actions: ActionResult[] = [];
  for (const area of areas) {
    for (const page of area.pages) {
      if (!isListed(page)) continue;
      const pageTier = rankPage(page, normalized, words);
      if (pageTier !== null) pages.push({ page, area, tier: pageTier });
      for (const actionName of page.actions ?? []) {
        const actionTier = rankAction(actionName, normalized, words);
        if (actionTier !== null) actions.push({ page, area, actionName, tier: actionTier });
      }
    }
  }
  pages.sort((a, b) => a.tier - b.tier || a.page.label.localeCompare(b.page.label));
  actions.sort((a, b) => a.tier - b.tier || a.actionName.localeCompare(b.actionName));
  return { pages, actions: actions.slice(0, ACTIONS_SHOWN) };
}

/** The label with the part matching `query` picked out; plain text when there is nothing to highlight. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const index = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;
  if (index === -1) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <Typography
        as="mark"
        tone="inherit"
        weight="semibold"
        className="bg-transparent text-neutral-900"
      >
        {text.slice(index, index + query.length)}
      </Typography>
      {text.slice(index + query.length)}
    </>
  );
}

/** Where a result sits in the system, shown as a trail of one to three segments. */
function Crumbs({ segments }: { segments: string[] }) {
  return (
    <Box className="flex min-w-0 items-center gap-1">
      {segments.map((segment, i) => (
        <Box key={segment} className="flex min-w-0 items-center gap-1">
          {i > 0 ? (
            <ChevronRight size={12} aria-hidden className="shrink-0 text-neutral-400" />
          ) : null}
          <Typography size="xs" tone="muted" truncate>
            {segment}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

function groupPages(pages: NewTabPage[]): Section[] {
  const sections: Section[] = [];
  const byGroupId = new Map<string, Section>();
  for (const page of pages) {
    const existing = page.group ? byGroupId.get(page.group.id) : undefined;
    if (existing) {
      existing.pages.push(page);
      continue;
    }
    const section: Section = { group: page.group, pages: [page] };
    sections.push(section);
    if (page.group) byGroupId.set(page.group.id, section);
  }
  return sections;
}

interface Section {
  group?: NewTabPage["group"];
  pages: NewTabPage[];
}

const pageKey = (pageId: string) => `page:${pageId}`;
const actionKey = (pageId: string, actionName: string) => `action:${pageId}:${actionName}`;
const pageIdOfKey = (key: string) => key.split(":")[1] ?? "";

/** The one "Planned" pill, shared by every place a planned page shows one (the title
 * row, a sheet row, a desktop list row) - a single stable component instead of 4
 * copies of the same markup. */
function PlannedBadge({ label }: { label: string }) {
  return (
    <Badge variant="soft" tone="neutral" size="sm" className="shrink-0">
      {label}
    </Badge>
  );
}

/** The title row of a page: its icon, name, and the Planned badge or its note. */
function PageTitle({
  page,
  labels,
  as = "h2",
}: {
  page: NewTabPage;
  labels: NewTabDialogLabels;
  as?: "h2" | "h3";
}) {
  const Icon = page.icon ?? FileText;
  return (
    <Box className="flex min-w-0 items-start gap-3">
      <Box
        as="span"
        aria-hidden
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-100"
      >
        <Icon size={20} strokeWidth={1.75} aria-hidden className="shrink-0 text-neutral-500" />
      </Box>
      <Box className="flex min-w-0 flex-wrap items-center gap-2">
        <Typography as={as} size="md" weight="semibold" truncate>
          {page.label}
        </Typography>
        {!isAvailable(page) ? <PlannedBadge label={labels.plannedBadgeLabel} /> : null}
        {page.note ? (
          <Typography
            as="span"
            size="xs"
            tone="muted"
            className="shrink-0 rounded-md bg-neutral-100 px-1.5 py-0.5"
          >
            {page.note}
          </Typography>
        ) : null}
      </Box>
    </Box>
  );
}

/** What a page is for and what can be done on it: the description, its main capabilities and the full action list. */
function PageDetails({ page, labels }: { page: NewTabPage; labels: NewTabDialogLabels }) {
  const available = isAvailable(page);
  const [expanded, setExpanded] = useState(false);
  const actions = page.actions ?? [];
  const capabilities = page.capabilities ?? [];

  const shownCapabilities = capabilities.slice(0, CAPABILITIES_SHOWN);
  const moreCapabilities = capabilities.length - shownCapabilities.length;
  const sampleActions = capabilities.length > 0 ? [] : actions.slice(0, CAPABILITIES_SHOWN);

  return (
    <>
      <Typography size="sm">{page.description}</Typography>

      {shownCapabilities.length > 0 ? (
        <Box as="section" aria-label={labels.keyCapabilitiesHeading} className="mt-5">
          <Typography as="h3" size="xs" tone="muted" className="mb-2">
            {labels.keyCapabilitiesHeading}
          </Typography>
          <Box as="ul" className="flex flex-col gap-2.5">
            {shownCapabilities.map((capability) => (
              <Box as="li" key={capability.id} className="flex flex-col">
                <Typography as="span" size="sm" weight="medium">
                  {capability.label}
                </Typography>
                <Typography as="span" size="xs" tone="muted">
                  {capability.description}
                </Typography>
              </Box>
            ))}
          </Box>
          {moreCapabilities > 0 ? (
            <Typography size="xs" tone="muted" className="mt-2">
              {labels.moreCapabilitiesLabel(moreCapabilities)}
            </Typography>
          ) : null}
        </Box>
      ) : sampleActions.length > 0 ? (
        <Box
          as="section"
          aria-label={available ? labels.keyCapabilitiesHeading : labels.plannedCapabilitiesHeading}
          className="mt-5"
        >
          <Typography as="h3" size="xs" tone="muted" className="mb-2">
            {available ? labels.keyCapabilitiesHeading : labels.plannedCapabilitiesHeading}
          </Typography>
          <Box as="ul" className="flex flex-col gap-1">
            {sampleActions.map((name) => (
              <Typography as="li" key={name} size="sm">
                {name}
              </Typography>
            ))}
          </Box>
        </Box>
      ) : null}

      {actions.length > 0 ? (
        <Box className="mt-4">
          <Button
            variant="ghost"
            size="sm"
            className="h-auto px-0 font-normal text-primary hover:bg-transparent hover:underline"
            aria-expanded={expanded}
            onClick={() => setExpanded((v) => !v)}
          >
            {expanded ? labels.hideActionsLabel : labels.viewAllActionsLabel(actions.length)}
          </Button>
          {expanded ? (
            <Box as="ul" className="mt-2 flex flex-col gap-1 border-t border-neutral-100 pt-3">
              {actions.map((name) => (
                <Typography as="li" key={name} size="sm" tone="muted">
                  {name}
                </Typography>
              ))}
            </Box>
          ) : null}
        </Box>
      ) : null}
    </>
  );
}

/** The right column of the desktop dialog: where the page sits, its title with the button that opens it, then its details. */
function Preview({
  page,
  area,
  labels,
  onOpen,
}: {
  page: NewTabPage;
  area: NewTabArea;
  labels: NewTabDialogLabels;
  onOpen: () => void;
}) {
  const available = isAvailable(page);
  return (
    <Box className="flex min-h-0 min-w-0 flex-1 flex-col">
      <Box className="shrink-0 border-b border-neutral-200 px-5 py-4">
        <Box className="mb-2">
          <Crumbs segments={page.group ? [area.label, page.group.label] : [area.label]} />
        </Box>
        <Box className="flex items-start justify-between gap-4">
          <PageTitle page={page} labels={labels} />
          <Button variant="primary" disabled={!available} className="shrink-0" onClick={onOpen}>
            {available ? labels.openInNewTabLabel : labels.plannedLabel}
          </Button>
        </Box>
      </Box>

      <Box className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <PageDetails page={page} labels={labels} />
      </Box>
    </Box>
  );
}

/** One row of the phone sheet that leads one layer deeper: an icon, a title, a muted second line and a chevron. */
function SheetRow({
  icon: Icon,
  label,
  trail,
  query = "",
  planned,
  plannedLabel,
  onSelect,
}: {
  icon: LucideIcon;
  label: string;
  trail: string;
  query?: string;
  planned?: boolean;
  plannedLabel: string;
  onSelect: () => void;
}) {
  return (
    <Button
      variant="ghost"
      className="h-auto min-h-[52px] w-full justify-start gap-3 rounded-lg px-3 py-2 text-left font-normal no-underline"
      onClick={onSelect}
    >
      <Box
        as="span"
        aria-hidden
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-100"
      >
        <Icon size={18} strokeWidth={1.75} className="text-neutral-500" />
      </Box>
      <Box as="span" className="flex min-w-0 flex-1 flex-col">
        <Typography as="span" size="sm" weight="medium" tone="inherit" truncate>
          <Highlighted text={label} query={query} />
        </Typography>
        <Typography as="span" size="xs" tone="muted" truncate>
          {trail}
        </Typography>
      </Box>
      {planned ? <PlannedBadge label={plannedLabel} /> : null}
      <ChevronRight size={16} aria-hidden className="shrink-0 text-neutral-400" />
    </Button>
  );
}

/** The root layer's content: the search results while typing, the list of areas
 * otherwise. Early-return per state instead of a nested ternary
 * (.claude/rules/components-and-hooks.md #2). */
function SheetAreasResults({
  searching,
  trimmedQuery,
  pageResults,
  actionResults,
  areas,
  isListed,
  labels,
  onPushPage,
  onPushArea,
}: {
  searching: boolean;
  trimmedQuery: string;
  pageResults: PageResult[];
  actionResults: ActionResult[];
  areas: NewTabArea[];
  isListed: (page: NewTabPage) => boolean;
  labels: NewTabDialogLabels;
  onPushPage: (pageId: string) => void;
  onPushArea: (areaId: string) => void;
}) {
  if (!searching) {
    return (
      <>
        <SheetHeading>{labels.businessAreasHeading}</SheetHeading>
        {areas.map((item) => {
          const count = item.pages.filter(isListed).length;
          return (
            <SheetRow
              key={item.id}
              icon={item.icon}
              label={item.label}
              trail={item.description ?? labels.pagesHeading(count)}
              plannedLabel={labels.plannedBadgeLabel}
              onSelect={() => onPushArea(item.id)}
            />
          );
        })}
      </>
    );
  }

  if (pageResults.length === 0 && actionResults.length === 0) {
    return (
      <Typography size="sm" tone="muted" className="px-3 py-8 text-center">
        {labels.noMatchesMessage(trimmedQuery)}
      </Typography>
    );
  }

  return (
    <>
      {pageResults.length > 0 ? (
        <SheetHeading>{labels.pagesHeading(pageResults.length)}</SheetHeading>
      ) : null}
      {pageResults.map(({ page, area: owner }) => (
        <SheetRow
          key={page.id}
          icon={page.icon ?? FileText}
          label={page.label}
          trail={page.group ? `${owner.label} › ${page.group.label}` : owner.label}
          query={trimmedQuery}
          planned={!isAvailable(page)}
          plannedLabel={labels.plannedBadgeLabel}
          onSelect={() => onPushPage(page.id)}
        />
      ))}
      {actionResults.length > 0 ? (
        <SheetHeading>{labels.actionsHeading(actionResults.length)}</SheetHeading>
      ) : null}
      {actionResults.map(({ page, area: owner, actionName }) => (
        <SheetRow
          key={actionKey(page.id, actionName)}
          icon={page.icon ?? FileText}
          label={actionName}
          trail={`${owner.label} › ${page.label}`}
          query={trimmedQuery}
          plannedLabel={labels.plannedBadgeLabel}
          onSelect={() => onPushPage(page.id)}
        />
      ))}
    </>
  );
}

function SheetHeading({ children }: { children: string }) {
  return (
    <Typography
      as="h3"
      size="xs"
      weight="semibold"
      tone="muted"
      className="px-3 pb-1 pt-4 first:pt-1"
    >
      {children}
    </Typography>
  );
}

/** Where the sheet is: the list of areas, the pages of one area, or one page. */
type SheetLayer =
  { kind: "areas" } | { kind: "pages"; areaId: string } | { kind: "page"; pageId: string };

interface NewTabSheetProps {
  areas: NewTabArea[];
  labels: NewTabDialogLabels;
  isListed: (page: NewTabPage) => boolean;
  findPage: (pageId: string) => { page: NewTabPage; area: NewTabArea } | undefined;
  query: string;
  onQuery: (query: string) => void;
  pageResults: PageResult[];
  actionResults: ActionResult[];
  onOpen: (pageId: string) => void;
  onClose: () => void;
}

/**
 * The "+" dialog on a phone: a bottom sheet that goes one layer deeper at a time, as a
 * phone app does. The first layer lists the areas (or the search results), the second
 * the pages of the chosen area, the third one page with the button that opens it.
 */
function NewTabSheet({
  areas,
  labels,
  isListed,
  findPage,
  query,
  onQuery,
  pageResults,
  actionResults,
  onOpen,
  onClose,
}: NewTabSheetProps) {
  const [stack, setStack] = useState<SheetLayer[]>([{ kind: "areas" }]);
  const layer = stack[stack.length - 1] ?? { kind: "areas" as const };
  const push = (next: SheetLayer) => setStack((current) => [...current, next]);
  const back = () => setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
  const trimmedQuery = query.trim();
  const searching = trimmedQuery.length > 0;
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef, true);

  const area = layer.kind === "pages" ? areas.find((item) => item.id === layer.areaId) : undefined;
  const entry = layer.kind === "page" ? findPage(layer.pageId) : undefined;
  // A clean lookup keyed by the layer's own discriminant, instead of an if/else-if
  // chain re-testing `layer.kind` (.claude/rules/components-and-hooks.md #11).
  const titleByLayer: Record<SheetLayer["kind"], string> = {
    areas: labels.openAPageTitle,
    pages: area?.label ?? "",
    page: entry?.page.label ?? "",
  };
  const title = titleByLayer[layer.kind];

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    if (stack.length > 1) back();
    else onClose();
  };

  return (
    <Box className="fixed inset-0 z-[300] flex items-end" onKeyDown={handleKeyDown}>
      <Box
        className="motion-drawer-backdrop absolute inset-0 bg-neutral-900/30"
        aria-hidden
        onClick={onClose}
      />
      <Box
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="motion-sheet-up relative flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t border-neutral-200 bg-surface-card pb-[env(safe-area-inset-bottom)] shadow-xl"
      >
        <Box aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-neutral-300" />
        <Box className="flex h-12 shrink-0 items-center gap-1 px-2">
          {stack.length > 1 ? (
            <Button
              variant="ghost"
              iconOnly
              icon={<ChevronLeft />}
              aria-label={labels.backLabel}
              className="h-10 w-10 shrink-0 text-neutral-600"
              onClick={back}
            />
          ) : (
            <Box aria-hidden className="w-2 shrink-0" />
          )}
          <Typography as="h2" size="md" weight="semibold" truncate className="min-w-0 flex-1">
            {title}
          </Typography>
          <Button
            variant="ghost"
            iconOnly
            icon={<X />}
            aria-label={labels.closeLabel}
            className="h-10 w-10 shrink-0 text-neutral-500"
            onClick={onClose}
          />
        </Box>

        <Box
          key={stack.length}
          className={cn("flex min-h-0 flex-1 flex-col", stack.length > 1 && "motion-drawer-panel")}
        >
          {layer.kind === "areas" ? (
            <>
              <PanelSearchField
                aria-label={labels.searchAriaLabel}
                placeholder={labels.searchPlaceholder}
                value={query}
                onChange={(e) => onQuery(e.target.value)}
                className="px-4 py-3"
              />
              <Box className="min-h-0 flex-1 overflow-y-auto px-2 pb-4 pt-2">
                <SheetAreasResults
                  searching={searching}
                  trimmedQuery={trimmedQuery}
                  pageResults={pageResults}
                  actionResults={actionResults}
                  areas={areas}
                  isListed={isListed}
                  labels={labels}
                  onPushPage={(pageId) => push({ kind: "page", pageId })}
                  onPushArea={(areaId) => push({ kind: "pages", areaId })}
                />
              </Box>
            </>
          ) : null}

          {layer.kind === "pages" && area ? (
            <Box className="min-h-0 flex-1 overflow-y-auto border-t border-neutral-100 px-2 pb-4 pt-2">
              {groupPages(area.pages.filter(isListed)).map((section, i) => (
                <Box key={section.group?.id ?? `ungrouped-${i}`} className="flex flex-col">
                  {section.group ? <SheetHeading>{section.group.label}</SheetHeading> : null}
                  {section.pages.map((page) => (
                    <SheetRow
                      key={page.id}
                      icon={page.icon ?? FileText}
                      label={page.label}
                      trail={page.description}
                      planned={!isAvailable(page)}
                      plannedLabel={labels.plannedBadgeLabel}
                      onSelect={() => push({ kind: "page", pageId: page.id })}
                    />
                  ))}
                </Box>
              ))}
            </Box>
          ) : null}

          {layer.kind === "page" && entry ? (
            <>
              <Box className="min-h-0 flex-1 overflow-y-auto border-t border-neutral-100 px-4 py-4">
                <Box className="mb-3">
                  <Crumbs
                    segments={
                      entry.page.group
                        ? [entry.area.label, entry.page.group.label]
                        : [entry.area.label]
                    }
                  />
                </Box>
                <Box className="mb-4">
                  <PageTitle page={entry.page} labels={labels} as="h3" />
                </Box>
                <PageDetails page={entry.page} labels={labels} />
              </Box>
              <Box className="shrink-0 border-t border-neutral-200 px-4 py-3">
                <Button
                  variant="primary"
                  fullWidth
                  disabled={!isAvailable(entry.page)}
                  onClick={() => onOpen(entry.page.id)}
                >
                  {isAvailable(entry.page) ? labels.openInNewTabLabel : labels.plannedLabel}
                </Button>
              </Box>
            </>
          ) : null}
        </Box>
      </Box>
    </Box>
  );
}

/** The desktop middle column's content: the search results while typing, the chosen
 * area's pages (grouped, collapsible) otherwise. Early-return per state instead of a
 * nested ternary (.claude/rules/components-and-hooks.md #2) - the phone equivalent of
 * this is `SheetAreasResults` above, same reasoning. */
function DesktopPagesColumn({
  searching,
  trimmedQuery,
  pageResults,
  actionResults,
  browsedPages,
  sections,
  isCollapsed,
  chosenKey,
  labels,
  onSelectKey,
  onOpenPage,
  onToggleGroup,
}: {
  searching: boolean;
  trimmedQuery: string;
  pageResults: PageResult[];
  actionResults: ActionResult[];
  browsedPages: NewTabPage[];
  sections: Section[];
  isCollapsed: (section: Section) => boolean;
  chosenKey: string | undefined;
  labels: NewTabDialogLabels;
  onSelectKey: (key: string) => void;
  onOpenPage: (pageId: string) => void;
  onToggleGroup: (groupId: string) => void;
}) {
  if (searching) {
    if (pageResults.length === 0 && actionResults.length === 0) {
      return (
        <Typography size="sm" tone="muted" className="px-2 py-4 text-center">
          {labels.noMatchesMessage(trimmedQuery)}
        </Typography>
      );
    }
    return (
      <>
        {pageResults.length > 0 ? (
          <Box className="flex flex-col gap-0.5">
            <Typography as="h3" size="xs" weight="medium" tone="muted" className="px-2 py-1">
              {labels.pagesHeading(pageResults.length)}
            </Typography>
            {pageResults.map(({ page, area }) => (
              <Button
                key={page.id}
                variant="ghost"
                aria-current={pageKey(page.id) === chosenKey}
                className="h-auto flex-col items-stretch gap-0.5 px-2 py-1.5 text-left font-normal no-underline"
                onClick={() => onSelectKey(pageKey(page.id))}
                onDoubleClick={() => onOpenPage(page.id)}
              >
                <Box className="flex items-center justify-between gap-2">
                  <Typography
                    as="span"
                    size="sm"
                    tone="inherit"
                    weight={pageKey(page.id) === chosenKey ? "medium" : "normal"}
                    truncate
                  >
                    <Highlighted text={page.label} query={trimmedQuery} />
                  </Typography>
                  {isAvailable(page) ? null : <PlannedBadge label={labels.plannedBadgeLabel} />}
                </Box>
                <Crumbs segments={page.group ? [area.label, page.group.label] : [area.label]} />
              </Button>
            ))}
          </Box>
        ) : null}
        {actionResults.length > 0 ? (
          <Box className={cn("flex flex-col gap-0.5", pageResults.length > 0 && "mt-3")}>
            <Typography as="h3" size="xs" weight="medium" tone="muted" className="px-2 py-1">
              {labels.actionsHeading(actionResults.length)}
            </Typography>
            {actionResults.map(({ page, area, actionName }) => {
              const key = actionKey(page.id, actionName);
              return (
                <Button
                  key={key}
                  variant="ghost"
                  aria-current={key === chosenKey}
                  className="h-auto flex-col items-stretch gap-0.5 px-2 py-1.5 text-left font-normal no-underline"
                  onClick={() => onSelectKey(key)}
                  onDoubleClick={() => onOpenPage(page.id)}
                >
                  <Typography
                    as="span"
                    size="sm"
                    tone="inherit"
                    weight={key === chosenKey ? "medium" : "normal"}
                    truncate
                  >
                    <Highlighted text={actionName} query={trimmedQuery} />
                  </Typography>
                  <Crumbs
                    segments={
                      page.group
                        ? [area.label, page.group.label, page.label]
                        : [area.label, page.label]
                    }
                  />
                </Button>
              );
            })}
          </Box>
        ) : null}
      </>
    );
  }

  if (browsedPages.length === 0) {
    return (
      <Typography size="sm" tone="muted" className="px-2 py-4 text-center">
        {labels.noPagesInAreaMessage}
      </Typography>
    );
  }

  return (
    <>
      {sections.map((section, i) => {
        const collapsed = isCollapsed(section);
        const group = section.group;
        return (
          <Box key={group?.id ?? `ungrouped-${i}`} className="flex flex-col">
            {group ? (
              <Button
                variant="ghost"
                aria-expanded={!collapsed}
                className="mt-1.5 h-7 justify-start gap-1 px-2 font-normal text-neutral-900 no-underline first:mt-0"
                onClick={() => onToggleGroup(group.id)}
              >
                <ChevronRight
                  size={12}
                  aria-hidden
                  className={cn("shrink-0 transition-transform", !collapsed && "rotate-90")}
                />
                <Typography as="span" size="sm" weight="semibold" tone="inherit">
                  {group.label}
                </Typography>
              </Button>
            ) : null}
            {collapsed
              ? null
              : section.pages.map((page) => {
                  const selected = pageKey(page.id) === chosenKey;
                  return (
                    <Button
                      key={page.id}
                      variant="ghost"
                      aria-current={selected}
                      title={page.description}
                      className={cn(
                        "h-8 justify-between gap-2 pr-2 pl-5 no-underline",
                        selected && "bg-neutral-100",
                      )}
                      onClick={() => onSelectKey(pageKey(page.id))}
                      onDoubleClick={() => onOpenPage(page.id)}
                    >
                      <Typography
                        as="span"
                        size="sm"
                        tone="inherit"
                        weight={selected ? "medium" : "normal"}
                        truncate
                      >
                        {page.label}
                      </Typography>
                      {isAvailable(page) ? null : <PlannedBadge label={labels.plannedBadgeLabel} />}
                    </Button>
                  );
                })}
          </Box>
        );
      })}
    </>
  );
}

/**
 * The "+" dialog, in three columns: the areas on the left, the chosen area's pages in
 * the middle grouped by what they are for, and an overview of the chosen page on the
 * right with the button that opens it in a new tab. Typing splits the results into
 * matching pages and matching actions. Arrow keys move, Enter opens, Escape closes.
 */
export function NewTabDialog({
  areas,
  labels,
  initialPageId,
  onOpen,
  onClose,
  showPlanned = false,
}: NewTabDialogProps) {
  // Stable across renders (not just on `showPlanned` change) so `searchPages` below
  // can be memoized on it - an inline arrow function here would be a brand new
  // reference every render, defeating that memo entirely.
  const isListed = useCallback(
    (page: NewTabPage) => showPlanned || isAvailable(page),
    [showPlanned],
  );
  const listedAreas = useMemo(
    () => areas.filter((area) => area.pages.some(isListed)),
    [areas, isListed],
  );
  const findPage = (pageId: string) => {
    for (const area of areas) {
      const page = area.pages.find((item) => item.id === pageId);
      if (page) return { page, area };
    }
    return undefined;
  };

  const [areaId, setAreaId] = useState(
    () => (initialPageId ? findPage(initialPageId)?.area.id : undefined) ?? listedAreas[0]?.id,
  );
  const [selectedKey, setSelectedKey] = useState(() => pageKey(initialPageId ?? ""));
  const [query, setQuery] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const input = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const desktop = useMediaQuery(DESKTOP_QUERY);
  useFocusTrap(dialogRef, desktop);

  useEffect(() => {
    if (desktop) input.current?.focus();
  }, [desktop]);

  const current = listedAreas.find((area) => area.id === areaId) ?? listedAreas[0];
  const trimmedQuery = query.trim();
  const searching = trimmedQuery.length > 0;
  // Was an unmemoized call in the render body - re-ranked/sorted every area/page/
  // action on every render (every arrow-key press while browsing, every group
  // toggle), not just on a real query change. Harmless at today's 2-page catalog, but
  // this is exactly the place this file's own top comment says a 3rd+ page needs "no
  // further change" to keep working efficiently.
  const { pages: pageResults, actions: actionResults } = useMemo(
    () => searchPages(listedAreas, query, isListed),
    [listedAreas, query, isListed],
  );

  const browsedPages = current ? current.pages.filter(isListed) : [];
  const sections = groupPages(browsedPages);
  const chosenGroupId = browsedPages.find((page) => page.id === pageIdOfKey(selectedKey))?.group
    ?.id;
  const isCollapsed = (section: Section) =>
    Boolean(
      section.group && collapsedGroups.has(section.group.id) && section.group.id !== chosenGroupId,
    );

  const selectableKeys = searching
    ? [
        ...pageResults.map((r) => pageKey(r.page.id)),
        ...actionResults.map((r) => actionKey(r.page.id, r.actionName)),
      ]
    : sections.flatMap((section) =>
        isCollapsed(section) ? [] : section.pages.map((page) => pageKey(page.id)),
      );
  const chosenKey = selectableKeys.includes(selectedKey) ? selectedKey : selectableKeys[0];
  const chosen = chosenKey ? findPage(pageIdOfKey(chosenKey)) : undefined;

  const openPage = (pageId: string) => {
    const entry = findPage(pageId);
    if (entry && isAvailable(entry.page)) onOpen(pageId);
  };

  const moveSelection = (delta: 1 | -1) => {
    if (selectableKeys.length === 0) return;
    const index = selectableKeys.indexOf(chosenKey ?? "");
    const nextKey = selectableKeys[(index + delta + selectableKeys.length) % selectableKeys.length];
    if (nextKey) setSelectedKey(nextKey);
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      moveSelection(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveSelection(-1);
    } else if (e.key === "Enter" && chosen) {
      e.preventDefault();
      openPage(chosen.page.id);
    }
  };

  const toggleGroup = (groupId: string) =>
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });

  if (listedAreas.length === 0) {
    return (
      <Box
        className="fixed inset-0 z-[300] flex items-center justify-center px-4"
        onKeyDown={(e: KeyboardEvent) => e.key === "Escape" && onClose()}
      >
        <Box
          className="motion-drawer-backdrop absolute inset-0 bg-neutral-900/20"
          aria-hidden
          onClick={onClose}
        />
        <Box
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={labels.dialogAriaLabel}
          className="motion-switcher-pop relative flex w-full max-w-sm flex-col items-center gap-3 rounded-xl border border-neutral-200 bg-surface-card p-6 shadow-xl"
        >
          <Typography size="sm" tone="muted" className="text-center">
            {labels.noAreasMessage}
          </Typography>
          <Button variant="ghost" onClick={onClose}>
            {labels.closeLabel}
          </Button>
        </Box>
      </Box>
    );
  }

  if (!desktop) {
    return (
      <NewTabSheet
        areas={listedAreas}
        labels={labels}
        isListed={isListed}
        findPage={findPage}
        query={query}
        onQuery={setQuery}
        pageResults={pageResults}
        actionResults={actionResults}
        onOpen={openPage}
        onClose={onClose}
      />
    );
  }

  return (
    <Box
      className="fixed inset-0 z-[300] flex items-start justify-center px-4 pt-[8vh]"
      onKeyDown={handleKeyDown}
    >
      <Box
        className="motion-drawer-backdrop absolute inset-0 bg-neutral-900/20"
        aria-hidden
        onClick={onClose}
      />
      <Box
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={labels.dialogAriaLabel}
        className="motion-switcher-pop relative flex h-[min(34rem,76vh)] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-neutral-200 bg-surface-card shadow-xl"
      >
        <PanelSearchField
          ref={input}
          aria-label={labels.searchAriaLabel}
          placeholder={labels.searchPlaceholder}
          shortcut={[labels.escapeHint]}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="px-4 py-3"
        />

        <Box className="flex min-h-0 flex-1">
          <Box
            as="nav"
            aria-label={labels.areasAriaLabel}
            className="flex w-48 shrink-0 flex-col gap-0.5 overflow-y-auto border-r border-neutral-200 p-2"
          >
            {listedAreas.map((area) => {
              const Icon = area.icon;
              const selected = area.id === current?.id && !searching;
              return (
                <Button
                  key={area.id}
                  variant="ghost"
                  aria-current={selected}
                  title={area.description}
                  className={cn(
                    "h-8 justify-start gap-2 px-2 font-normal no-underline",
                    selected && "bg-neutral-100 font-medium",
                  )}
                  onClick={() => {
                    setQuery("");
                    setAreaId(area.id);
                    setSelectedKey(pageKey(area.pages.find(isListed)?.id ?? ""));
                  }}
                >
                  <Icon size={15} strokeWidth={1.7} aria-hidden className="shrink-0" />
                  <Typography as="span" size="sm" tone="inherit" truncate>
                    {area.label}
                  </Typography>
                </Button>
              );
            })}
          </Box>

          <Box
            as="nav"
            aria-label={labels.pagesAriaLabel}
            className="flex w-80 shrink-0 flex-col gap-1 overflow-y-auto border-r border-neutral-200 p-2"
          >
            <DesktopPagesColumn
              searching={searching}
              trimmedQuery={trimmedQuery}
              pageResults={pageResults}
              actionResults={actionResults}
              browsedPages={browsedPages}
              sections={sections}
              isCollapsed={isCollapsed}
              chosenKey={chosenKey}
              labels={labels}
              onSelectKey={setSelectedKey}
              onOpenPage={openPage}
              onToggleGroup={toggleGroup}
            />
          </Box>

          {chosen ? (
            <Preview
              key={chosen.page.id}
              page={chosen.page}
              area={chosen.area}
              labels={labels}
              onOpen={() => openPage(chosen.page.id)}
            />
          ) : null}
        </Box>
      </Box>
    </Box>
  );
}
