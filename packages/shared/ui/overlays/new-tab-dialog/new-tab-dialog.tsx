"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { DESKTOP_QUERY, useMediaQuery } from "../../../hooks/useMediaQuery";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { Typography } from "../../atoms/typography";
import { cn } from "../../utils/cn";
import { uiOverlayPanel, uiScrimBackdrop } from "../../utils/ui-surface";
import { getNextListIndex } from "../list-navigation";
import { PanelSearchField } from "../panel-search-field";
import { useModalDialog } from "../use-modal-dialog";
import { DesktopPagesColumn, Preview, SELECT_KEY_ATTRIBUTE } from "./desktop";
import { NewTabSheet } from "./mobile";
import { actionKey, groupPages, isAvailable, pageIdOfKey, pageKey, searchPages } from "./search";
import type {
  NewTabArea,
  NewTabDialogLabels,
  NewTabDialogProps,
  NewTabPage,
  Section,
} from "./types";

export type {
  NewTabArea,
  NewTabCapability,
  NewTabDialogLabels,
  NewTabDialogProps,
  NewTabPage,
} from "./types";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const AREA_ICON_SIZE = 15;

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function findPageIn(areas: NewTabArea[], pageId: string) {
  for (const area of areas) {
    const page = area.pages.find((item) => item.id === pageId);

    if (page) {
      return { page, area };
    }
  }

  return undefined;
}

/** Escape closes, marked handled so an enclosing drawer stays open. */
function handleEscape(event: KeyboardEvent, onClose: () => void) {
  if (event.key !== "Escape") return;

  event.preventDefault();
  event.stopPropagation();
  onClose();
}

// -----------------------------------------------------------------------------
// Sub-components
// -----------------------------------------------------------------------------

function EmptyCatalogDialog({
  labels,
  onClose,
}: {
  labels: NewTabDialogLabels;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useModalDialog(dialogRef);

  return (
    <Box
      className="fixed inset-0 z-[300] flex items-center justify-center px-4"
      onKeyDown={(event: KeyboardEvent) => handleEscape(event, onClose)}
    >
      <Box className={cn("absolute", uiScrimBackdrop)} aria-hidden onClick={onClose} />

      <Box
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={labels.dialogAriaLabel}
        tabIndex={-1}
        className={cn(
          uiOverlayPanel,
          "motion-switcher-pop relative flex w-full max-w-96 flex-col items-center gap-3 rounded-xl border p-6 focus:outline-none",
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
  const isListed = (page: NewTabPage) => showPlanned || isAvailable(page);

  const listedAreas = areas.filter((area) => area.pages.some(isListed));

  const findPage = (pageId: string) => findPageIn(areas, pageId);

  const [areaId, setAreaId] = useState(
    () => (initialPageId ? findPage(initialPageId)?.area.id : undefined) ?? listedAreas[0]?.id,
  );

  const [selectedKey, setSelectedKey] = useState(() => pageKey(initialPageId ?? ""));

  const [query, setQuery] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(() => new Set());

  const input = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const desktop = useMediaQuery(DESKTOP_QUERY);
  const isEmpty = listedAreas.length === 0;

  // The mobile sheet and the empty state are dialogs of their own, with their own hook.
  useModalDialog(dialogRef, { active: desktop && !isEmpty, initialFocusRef: input });

  const current = listedAreas.find((area) => area.id === areaId) ?? listedAreas[0];

  const trimmedQuery = query.trim();
  const searching = trimmedQuery.length > 0;

  const { pages: pageResults, actions: actionResults } = searchPages(listedAreas, query, isListed);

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

  const chosenActionName = actionResults.find(
    (result) => actionKey(result.page.id, result.actionName) === chosenKey,
  )?.actionName;

  const openPage = (pageId: string) => {
    const entry = findPage(pageId);

    if (entry && isAvailable(entry.page)) {
      onOpen(pageId);
    }
  };

  const scrollKeyIntoView = (key: string) => {
    const rows = dialogRef.current?.querySelectorAll<HTMLElement>(`[${SELECT_KEY_ATTRIBUTE}]`);
    const row = Array.from(rows ?? []).find(
      (element) => element.getAttribute(SELECT_KEY_ATTRIBUTE) === key,
    );

    row?.scrollIntoView({ block: "nearest" });
  };

  // Arrows/Enter only from the search field: elsewhere they belong to the focused button.
  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // Keys confirming an IME composition (Vietnamese Telex/VNI) are not commands.
    if (event.nativeEvent.isComposing) return;

    if (event.key === "Enter") {
      if (!chosen) return;

      event.preventDefault();
      openPage(chosen.page.id);
      return;
    }

    // Home/End stay with the text field (caret).
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

    event.preventDefault();

    // From the effective selection, not a stale selectedKey.
    const next = getNextListIndex(
      event.key,
      selectableKeys.indexOf(chosenKey ?? ""),
      selectableKeys.length,
    );
    const nextKey = next === null ? undefined : selectableKeys[next];

    if (nextKey) {
      setSelectedKey(nextKey);
      scrollKeyIntoView(nextKey);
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

  if (isEmpty) {
    return <EmptyCatalogDialog labels={labels} onClose={onClose} />;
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

  const hasNoMatches = searching && pageResults.length === 0 && actionResults.length === 0;

  return (
    <Box
      className="fixed inset-0 z-[300] flex items-start justify-center px-4 pt-[8vh]"
      onKeyDown={(event: KeyboardEvent) => handleEscape(event, onClose)}
    >
      <Box className={cn("absolute", uiScrimBackdrop)} aria-hidden onClick={onClose} />

      <Box
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={labels.dialogAriaLabel}
        tabIndex={-1}
        className={cn(
          uiOverlayPanel,
          "motion-switcher-pop relative flex h-[min(34rem,76vh)] w-full max-w-5xl flex-col overflow-hidden rounded-xl border focus:outline-none",
        )}
      >
        <PanelSearchField
          ref={input}
          aria-label={labels.searchAriaLabel}
          placeholder={labels.searchPlaceholder}
          shortcut={[labels.escapeHint]}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleSearchKeyDown}
          className="px-4 py-3"
        />

        {/* What arrows select (or that nothing matches), for screen readers: focus stays
            in the search field. */}
        <Box role="status" className="sr-only">
          {hasNoMatches
            ? labels.noMatchesMessage(trimmedQuery)
            : (chosenActionName ?? chosen?.page.label)}
        </Box>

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
                  aria-current={selected ? "true" : undefined}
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
                  <Icon size={AREA_ICON_SIZE} strokeWidth={1.7} aria-hidden className="shrink-0" />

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
