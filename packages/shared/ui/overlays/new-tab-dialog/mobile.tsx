import { ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { Typography } from "../../atoms/typography";
import { cn } from "../../utils/cn";
import { uiOverlayPanel, uiSubtleIcon } from "../../utils/ui-surface";
import { PanelSearchField } from "../panel-search-field";
import { useModalDialog } from "../use-modal-dialog";
import { actionKey, groupPages, isAvailable } from "./search";
import { Crumbs, Highlighted, PageDetails, PageTitle, PlannedBadge, SheetHeading } from "./shared";
import type { ActionResult, NewTabArea, NewTabDialogLabels, NewTabPage, PageResult } from "./types";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const ROW_ICON_SIZE = 18;
const ROW_CHEVRON_SIZE = 16;

// -----------------------------------------------------------------------------
// Internal types
// -----------------------------------------------------------------------------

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
// Mobile sheet components
// -----------------------------------------------------------------------------

export function SheetRow({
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
        <Icon size={ROW_ICON_SIZE} strokeWidth={1.75} className="text-neutral-500" />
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

      <ChevronRight size={ROW_CHEVRON_SIZE} aria-hidden className={uiSubtleIcon} />
    </Button>
  );
}

export function SheetAreasResults({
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

export function NewTabSheet({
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

  // Focus goes to the sheet, not the search field: no on-screen keyboard popping up.
  useModalDialog(dialogRef);

  // A layer change unmounts the pressed row: bring focus back into the sheet.
  const depth = stack.length;
  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, [depth]);

  const area = layer.kind === "pages" ? areas.find((item) => item.id === layer.areaId) : undefined;

  const entry = layer.kind === "page" ? findPage(layer.pageId) : undefined;

  const titleByLayer: Record<SheetLayer["kind"], string> = {
    areas: labels.openAPageTitle,
    pages: area?.label ?? "",
    page: entry?.page.label ?? "",
  };

  const title = titleByLayer[layer.kind] || labels.dialogAriaLabel;

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;

    // Marked handled: an enclosing drawer must not close on the same press.
    event.preventDefault();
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
        tabIndex={-1}
        className={cn(
          uiOverlayPanel,
          "motion-sheet-up relative flex h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl border-t pb-[env(safe-area-inset-bottom)] focus:outline-none",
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
