import { ChevronRight, FileText } from "lucide-react";
import { useState } from "react";
import { Badge } from "../../atoms/badge";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { Typography } from "../../atoms/typography";
import { uiMutedIcon, uiSubtleIcon } from "../../utils/ui-surface";
import { isAvailable } from "./search";
import type { NewTabDialogLabels, NewTabPage } from "./types";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const CAPABILITIES_SHOWN = 4;

// -----------------------------------------------------------------------------
// Shared presentational components (used by both the desktop and mobile layouts)
// -----------------------------------------------------------------------------

export function Highlighted({ text, query }: { text: string; query: string }) {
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

export function Crumbs({ segments }: { segments: string[] }) {
  return (
    <Box className="flex min-w-0 items-center gap-1">
      {segments.map((segment, index) => (
        <Box key={`${index}-${segment}`} className="flex min-w-0 items-center gap-1">
          {index > 0 ? <ChevronRight size={12} aria-hidden className={uiSubtleIcon} /> : null}

          <Typography size="xs" tone="muted" truncate>
            {segment}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

export function PlannedBadge({ label }: { label: string }) {
  return (
    <Badge variant="soft" tone="neutral" size="sm" className="shrink-0">
      {label}
    </Badge>
  );
}

export function PageTitle({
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
        <Icon size={20} strokeWidth={1.75} aria-hidden className={uiMutedIcon} />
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

export function PageDetails({ page, labels }: { page: NewTabPage; labels: NewTabDialogLabels }) {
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

export function SheetHeading({ children }: { children: string }) {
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
