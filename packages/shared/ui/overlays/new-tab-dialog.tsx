"use client";

import { ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useFocusTrap } from "../../hooks/useFocusTrap";
import { DESKTOP_QUERY, useMediaQuery } from "../../hooks/useMediaQuery";
import { Badge } from "../atoms/badge";
import { Box } from "../atoms/box";
import { Button } from "../atoms/button";
import { Typography } from "../atoms/typography";
import { cn } from "../utils/cn";
import { uiOverlayPanel } from "../utils/ui-surface";
import { PanelSearchField } from "./panel-search-field";

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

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
  group?: {
    id: string;
    label: string;
  };
  keywords?: string[];
  actions?: string[];
  capabilities?: NewTabCapability[];
  available?: boolean;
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
  initialPageId?: string;
  onOpen: (pageId: string) => void;
  onClose: () => void;
  showPlanned?: boolean;
}

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const CAPABILITIES_SHOWN = 4;
const ACTIONS_SHOWN = 12;

// -----------------------------------------------------------------------------
// Internal types
// -----------------------------------------------------------------------------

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

interface Section {
  group?: NewTabPage["group"];
  pages: NewTabPage[];
}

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

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

const isAvailable = (page: NewTabPage) => page.available !== false;

const pageKey = (pageId: string) => `page:${pageId}`;

const actionKey = (pageId: string, actionName: string) => `action:${pageId}:${actionName}`;

const pageIdOfKey = (key: string) => {
  if (key.startsWith("page:")) {
    return key.slice("page:".length);
  }

  if (key.startsWith("action:")) {
    const actionSeparator = key.indexOf(":", "action:".length);

    return actionSeparator === -1
      ? key.slice("action:".length)
      : key.slice("action:".length, actionSeparator);
  }

  return "";
};

/** Ranks a page by title, keywords and description. */
function rankPage(page: NewTabPage, query: string, words: string[]): PageResult["tier"] | null {
  const title = page.label.toLowerCase();
  const keywordText = (page.keywords ?? []).join(" ").toLowerCase();
  const descText = page.description.toLowerCase();

  const searchableText = `${title} ${keywordText} ${descText}`;

  if (!words.every((word) => searchableText.includes(word))) {
    return null;
  }

  if (title === query) return 0;
  if (title.includes(query)) return 1;
  if (words.every((word) => keywordText.includes(word))) return 2;

  return 3;
}

/** Ranks an action independently from its owning page. */
function rankAction(
  actionName: string,
  query: string,
  words: string[],
): ActionResult["tier"] | null {
  const text = actionName.toLowerCase();

  if (!words.every((word) => text.includes(word))) {
    return null;
  }

  if (text === query) return 0;
  if (text.includes(query)) return 1;

  return 2;
}

/** Searches pages and actions across all listed areas. */
function searchPages(areas: NewTabArea[], query: string, isListed: (page: NewTabPage) => boolean) {
  const normalized = query.trim().toLowerCase();
  const words = normalized.split(/\s+/).filter(Boolean);

  if (words.length === 0) {
    return {
      pages: [] as PageResult[],
      actions: [] as ActionResult[],
    };
  }

  const pages: PageResult[] = [];
  const actions: ActionResult[] = [];

  for (const area of areas) {
    for (const page of area.pages) {
      if (!isListed(page)) continue;

      const pageTier = rankPage(page, normalized, words);

      if (pageTier !== null) {
        pages.push({
          page,
          area,
          tier: pageTier,
        });
      }

      for (const actionName of page.actions ?? []) {
        const actionTier = rankAction(actionName, normalized, words);

        if (actionTier !== null) {
          actions.push({
            page,
            area,
            actionName,
            tier: actionTier,
          });
        }
      }
    }
  }

  pages.sort((a, b) => a.tier - b.tier || a.page.label.localeCompare(b.page.label));

  actions.sort((a, b) => a.tier - b.tier || a.actionName.localeCompare(b.actionName));

  return {
    pages,
    actions: actions.slice(0, ACTIONS_SHOWN),
  };
}

/** Groups pages while preserving their original order. */
function groupPages(pages: NewTabPage[]): Section[] {
  const sections: Section[] = [];
  const byGroupId = new Map<string, Section>();

  for (const page of pages) {
    const existing = page.group ? byGroupId.get(page.group.id) : undefined;

    if (existing) {
      existing.pages.push(page);
      continue;
    }

    const section: Section = {
      group: page.group,
      pages: [page],
    };

    sections.push(section);

    if (page.group) {
      byGroupId.set(page.group.id, section);
    }
  }

  return sections;
}

// -----------------------------------------------------------------------------
// Shared internal components
// -----------------------------------------------------------------------------

function Highlighted({ text, query }: { text: string; query: string }) {
  const index = query ? text.toLowerCase().indexOf(query.toLowerCase()) : -1;

  if (index === -1) {
    return <>{text}</>;
  }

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

function Crumbs({ segments }: { segments: string[] }) {
  return (
    <Box className="flex min-w-0 items-center gap-1">
      {segments.map((segment, index) => (
        <Box key={`${index}-${segment}`} className="flex min-w-0 items-center gap-1">
          {index > 0 ? (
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

function PlannedBadge({ label }: { label: string }) {
  return (
    <Badge variant="soft" tone="neutral" size="sm" className="shrink-0">
      {label}
    </Badge>
  );
}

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
            onClick={() => setExpanded((value) => !value)}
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

// -----------------------------------------------------------------------------
// Desktop preview
// -----------------------------------------------------------------------------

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

// -----------------------------------------------------------------------------
// Mobile sheet components
// -----------------------------------------------------------------------------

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

        {areas.map((area) => {
          const count = area.pages.filter(isListed).length;

          return (
            <SheetRow
              key={area.id}
              icon={area.icon}
              label={area.label}
              trail={area.description ?? labels.pagesHeading(count)}
              plannedLabel={labels.plannedBadgeLabel}
              onSelect={() => onPushArea(area.id)}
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

      {pageResults.map(({ page, area }) => (
        <SheetRow
          key={page.id}
          icon={page.icon ?? FileText}
          label={page.label}
          trail={page.group ? `${area.label} › ${page.group.label}` : area.label}
          query={trimmedQuery}
          planned={!isAvailable(page)}
          plannedLabel={labels.plannedBadgeLabel}
          onSelect={() => onPushPage(page.id)}
        />
      ))}

      {actionResults.length > 0 ? (
        <SheetHeading>{labels.actionsHeading(actionResults.length)}</SheetHeading>
      ) : null}

      {actionResults.map(({ page, area, actionName }) => (
        <SheetRow
          key={actionKey(page.id, actionName)}
          icon={page.icon ?? FileText}
          label={actionName}
          trail={`${area.label} › ${page.label}`}
          query={trimmedQuery}
          planned={!isAvailable(page)}
          plannedLabel={labels.plannedBadgeLabel}
          onSelect={() => onPushPage(page.id)}
        />
      ))}
    </>
  );
}

// -----------------------------------------------------------------------------
// Mobile sheet
// -----------------------------------------------------------------------------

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

  const layer = stack[stack.length - 1] ?? {
    kind: "areas" as const,
  };

  const push = (next: SheetLayer) => {
    setStack((current) => [...current, next]);
  };

  const back = () => {
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
  };

  const trimmedQuery = query.trim();
  const searching = trimmedQuery.length > 0;

  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, true);

  const area = layer.kind === "pages" ? areas.find((item) => item.id === layer.areaId) : undefined;

  const entry = layer.kind === "page" ? findPage(layer.pageId) : undefined;

  const titleByLayer: Record<SheetLayer["kind"], string> = {
    areas: labels.openAPageTitle,
    pages: area?.label ?? "",
    page: entry?.page.label ?? "",
  };

  const title = titleByLayer[layer.kind];

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;

    event.stopPropagation();

    if (stack.length > 1) {
      back();
    } else {
      onClose();
    }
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
        className={cn(
          uiOverlayPanel,
          "motion-sheet-up relative flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t pb-[env(safe-area-inset-bottom)]",
        )}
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
                onChange={(event) => onQuery(event.target.value)}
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
              {area.pages.filter(isListed).length === 0 ? (
                <Typography size="sm" tone="muted" className="px-3 py-8 text-center">
                  {labels.noPagesInAreaMessage}
                </Typography>
              ) : (
                groupPages(area.pages.filter(isListed)).map((section, index) => (
                  <Box key={section.group?.id ?? `ungrouped-${index}`} className="flex flex-col">
                    {section.group ? <SheetHeading>{section.group.label}</SheetHeading> : null}

                    {section.pages.map((page) => (
                      <SheetRow
                        key={page.id}
                        icon={page.icon ?? FileText}
                        label={page.label}
                        trail={page.description}
                        planned={!isAvailable(page)}
                        plannedLabel={labels.plannedBadgeLabel}
                        onSelect={() =>
                          push({
                            kind: "page",
                            pageId: page.id,
                          })
                        }
                      />
                    ))}
                  </Box>
                ))
              )}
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

// -----------------------------------------------------------------------------
// Desktop pages column
// -----------------------------------------------------------------------------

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

            {pageResults.map(({ page, area }) => {
              const key = pageKey(page.id);
              const selected = key === chosenKey;

              return (
                <Button
                  key={page.id}
                  variant="ghost"
                  aria-current={selected ? "page" : undefined}
                  className="h-auto flex-col items-stretch gap-0.5 px-2 py-1.5 text-left font-normal no-underline"
                  onClick={() => onSelectKey(key)}
                  onDoubleClick={() => onOpenPage(page.id)}
                >
                  <Box className="flex items-center justify-between gap-2">
                    <Typography
                      as="span"
                      size="sm"
                      tone="inherit"
                      weight={selected ? "medium" : "normal"}
                      truncate
                    >
                      <Highlighted text={page.label} query={trimmedQuery} />
                    </Typography>

                    {!isAvailable(page) ? <PlannedBadge label={labels.plannedBadgeLabel} /> : null}
                  </Box>

                  <Crumbs segments={page.group ? [area.label, page.group.label] : [area.label]} />
                </Button>
              );
            })}
          </Box>
        ) : null}

        {actionResults.length > 0 ? (
          <Box className={cn("flex flex-col gap-0.5", pageResults.length > 0 && "mt-3")}>
            <Typography as="h3" size="xs" weight="medium" tone="muted" className="px-2 py-1">
              {labels.actionsHeading(actionResults.length)}
            </Typography>

            {actionResults.map(({ page, area, actionName }) => {
              const key = actionKey(page.id, actionName);
              const selected = key === chosenKey;

              return (
                <Button
                  key={key}
                  variant="ghost"
                  aria-current={selected ? "page" : undefined}
                  className="h-auto flex-col items-stretch gap-0.5 px-2 py-1.5 text-left font-normal no-underline"
                  onClick={() => onSelectKey(key)}
                  onDoubleClick={() => onOpenPage(page.id)}
                >
                  <Typography
                    as="span"
                    size="sm"
                    tone="inherit"
                    weight={selected ? "medium" : "normal"}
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
      {sections.map((section, index) => {
        const collapsed = isCollapsed(section);
        const group = section.group;

        return (
          <Box key={group?.id ?? `ungrouped-${index}`} className="flex flex-col">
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
                  const key = pageKey(page.id);
                  const selected = key === chosenKey;

                  return (
                    <Button
                      key={page.id}
                      variant="ghost"
                      aria-current={selected ? "page" : undefined}
                      title={page.description}
                      className={cn(
                        "h-8 justify-between gap-2 pr-2 pl-5 no-underline",
                        selected && "bg-neutral-100",
                      )}
                      onClick={() => onSelectKey(key)}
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

                      {!isAvailable(page) ? (
                        <PlannedBadge label={labels.plannedBadgeLabel} />
                      ) : null}
                    </Button>
                  );
                })}
          </Box>
        );
      })}
    </>
  );
}

// -----------------------------------------------------------------------------
// Main component
// -----------------------------------------------------------------------------

export function NewTabDialog({
  areas,
  labels,
  initialPageId,
  onOpen,
  onClose,
  showPlanned = false,
}: NewTabDialogProps) {
  const isListed = useCallback(
    (page: NewTabPage) => showPlanned || isAvailable(page),
    [showPlanned],
  );

  const listedAreas = useMemo(
    () => areas.filter((area) => area.pages.some(isListed)),
    [areas, isListed],
  );

  const findPage = useCallback(
    (pageId: string) => {
      for (const area of areas) {
        const page = area.pages.find((item) => item.id === pageId);

        if (page) {
          return { page, area };
        }
      }

      return undefined;
    },
    [areas],
  );

  const [areaId, setAreaId] = useState(
    () => (initialPageId ? findPage(initialPageId)?.area.id : undefined) ?? listedAreas[0]?.id,
  );

  const [selectedKey, setSelectedKey] = useState(() => pageKey(initialPageId ?? ""));

  const [query, setQuery] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());

  const input = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const desktop = useMediaQuery(DESKTOP_QUERY);

  useFocusTrap(dialogRef, desktop || listedAreas.length === 0);

  useEffect(() => {
    if (desktop) {
      input.current?.focus();
    }
  }, [desktop]);

  const current = listedAreas.find((area) => area.id === areaId) ?? listedAreas[0];

  const trimmedQuery = query.trim();
  const searching = trimmedQuery.length > 0;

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
        ...pageResults.map((result) => pageKey(result.page.id)),
        ...actionResults.map((result) => actionKey(result.page.id, result.actionName)),
      ]
    : sections.flatMap((section) =>
        isCollapsed(section) ? [] : section.pages.map((page) => pageKey(page.id)),
      );

  const chosenKey = selectableKeys.includes(selectedKey) ? selectedKey : selectableKeys[0];

  const chosen = chosenKey ? findPage(pageIdOfKey(chosenKey)) : undefined;

  const openPage = (pageId: string) => {
    const entry = findPage(pageId);

    if (entry && isAvailable(entry.page)) {
      onOpen(pageId);
    }
  };

  const moveSelection = (delta: 1 | -1) => {
    if (selectableKeys.length === 0) {
      return;
    }

    // Use the effective selection, not a stale selectedKey.
    const currentIndex = selectableKeys.indexOf(chosenKey ?? "");

    const nextIndex = (currentIndex + delta + selectableKeys.length) % selectableKeys.length;

    const nextKey = selectableKeys[nextIndex];

    if (nextKey) {
      setSelectedKey(nextKey);
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      onClose();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      moveSelection(1);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      moveSelection(-1);
      return;
    }

    if (event.key === "Enter" && chosen) {
      event.preventDefault();
      openPage(chosen.page.id);
    }
  };

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((previous) => {
      const next = new Set(previous);

      if (next.has(groupId)) {
        next.delete(groupId);
      } else {
        next.add(groupId);
      }

      return next;
    });
  };

  // ---------------------------------------------------------------------------
  // Empty catalog
  // ---------------------------------------------------------------------------

  if (listedAreas.length === 0) {
    return (
      <Box
        className="fixed inset-0 z-[300] flex items-center justify-center px-4"
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key === "Escape") {
            onClose();
          }
        }}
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
          className={cn(
            uiOverlayPanel,
            "motion-switcher-pop relative flex w-full max-w-sm flex-col items-center gap-3 rounded-xl border p-6",
          )}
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

  // ---------------------------------------------------------------------------
  // Mobile layout
  // ---------------------------------------------------------------------------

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

  // ---------------------------------------------------------------------------
  // Desktop layout
  // ---------------------------------------------------------------------------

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
        className={cn(
          uiOverlayPanel,
          "motion-switcher-pop relative flex h-[min(34rem,76vh)] w-full max-w-5xl flex-col overflow-hidden rounded-xl border",
        )}
      >
        <PanelSearchField
          ref={input}
          aria-label={labels.searchAriaLabel}
          placeholder={labels.searchPlaceholder}
          shortcut={[labels.escapeHint]}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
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
                  aria-current={selected ? "location" : undefined}
                  title={area.description}
                  className={cn(
                    "h-8 justify-start gap-2 px-2 font-normal no-underline",
                    selected && "bg-neutral-100 font-medium",
                  )}
                  onClick={() => {
                    const firstPage = area.pages.find(isListed);

                    setQuery("");
                    setAreaId(area.id);
                    setSelectedKey(firstPage ? pageKey(firstPage.id) : "");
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
