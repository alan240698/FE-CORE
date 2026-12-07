"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useFocusTrap } from "../../../hooks/useFocusTrap";
import { DESKTOP_QUERY, useMediaQuery } from "../../../hooks/useMediaQuery";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { Typography } from "../../atoms/typography";
import { cn } from "../../utils/cn";
import { uiOverlayPanel, uiScrimBackdrop } from "../../utils/ui-surface";
import { PanelSearchField } from "../panel-search-field";
import { DesktopPagesColumn, Preview } from "./desktop";
import { NewTabSheet } from "./mobile";
import { actionKey, groupPages, isAvailable, pageIdOfKey, pageKey, searchPages } from "./search";
import type { NewTabDialogProps, NewTabPage, Section } from "./types";

export type {
  NewTabArea,
  NewTabCapability,
  NewTabDialogLabels,
  NewTabDialogProps,
  NewTabPage,
} from "./types";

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
        <Box className={cn("absolute", uiScrimBackdrop)} aria-hidden onClick={onClose} />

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
      <Box className={cn("absolute", uiScrimBackdrop)} aria-hidden onClick={onClose} />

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
