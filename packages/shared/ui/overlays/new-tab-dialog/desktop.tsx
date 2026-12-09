import { ChevronRight } from "lucide-react";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { Typography } from "../../atoms/typography";
import { cn } from "../../utils/cn";
import { actionKey, isAvailable, pageKey } from "./search";
import { Crumbs, Highlighted, PageDetails, PageTitle, PlannedBadge } from "./shared";
import type {
  ActionResult,
  NewTabArea,
  NewTabDialogLabels,
  NewTabPage,
  PageResult,
  Section,
} from "./types";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const GROUP_CHEVRON_SIZE = 12;

/** Attribute naming a row's selection key, so the dialog can scroll it into view. */
export const SELECT_KEY_ATTRIBUTE = "data-select-key";

// -----------------------------------------------------------------------------
// Desktop preview
// -----------------------------------------------------------------------------

export function Preview({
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
// Desktop pages column
// -----------------------------------------------------------------------------

export function DesktopPagesColumn({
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
                  aria-current={selected ? "true" : undefined}
                  data-select-key={key}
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
                  aria-current={selected ? "true" : undefined}
                  data-select-key={key}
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
                  size={GROUP_CHEVRON_SIZE}
                  aria-hidden
                  className={cn(
                    "shrink-0 motion-safe:transition-transform",
                    !collapsed && "rotate-90",
                  )}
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
                      aria-current={selected ? "true" : undefined}
                      data-select-key={key}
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
