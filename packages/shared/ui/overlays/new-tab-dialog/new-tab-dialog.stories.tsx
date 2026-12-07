import { House, LayoutGrid, Ticket } from "lucide-react";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "../../atoms/button";
import { NewTabDialog } from "./new-tab-dialog";
import type { NewTabArea, NewTabDialogLabels } from "./new-tab-dialog";

// -----------------------------------------------------------------------------
// Fixtures
// -----------------------------------------------------------------------------

const CORE_PAGES: NewTabArea["pages"] = [
  {
    id: "home",
    label: "Home",
    description: "The Archetype Group intranet portal",
    icon: House,
  },
  {
    id: "it-ticket",
    label: "IT Ticket",
    description: "Create and track IT support tickets",
    icon: Ticket,
  },
];

const areas: NewTabArea[] = [
  {
    id: "core",
    label: "Business areas",
    icon: LayoutGrid,
    pages: CORE_PAGES,
  },
];

const plannedAreas: NewTabArea[] = [
  {
    id: "core",
    label: "Business areas",
    icon: LayoutGrid,
    pages: [
      ...CORE_PAGES,
      {
        id: "asset-management",
        label: "Asset Management",
        description: "Manage company assets and equipment",
        icon: LayoutGrid,
        available: false,
        note: "Coming soon",
      },
    ],
  },
];

const capabilityAreas: NewTabArea[] = [
  {
    id: "core",
    label: "Business areas",
    icon: LayoutGrid,
    pages: [
      {
        id: "it-ticket",
        label: "IT Ticket",
        description: "Create, manage and track IT support requests.",
        icon: Ticket,
        group: {
          id: "it-service",
          label: "IT Service Management",
        },
        keywords: ["support", "request", "incident"],
        capabilities: [
          {
            id: "create",
            label: "Create tickets",
            description: "Submit IT support requests.",
          },
          {
            id: "track",
            label: "Track ticket status",
            description: "Follow the progress of submitted requests.",
          },
          {
            id: "assign",
            label: "Assign tickets",
            description: "Assign requests to technicians.",
          },
          {
            id: "approve",
            label: "Approve requests",
            description: "Review and approve IT service requests.",
          },
          {
            id: "report",
            label: "View reports",
            description: "Review ticket statistics and performance.",
          },
        ],
        actions: [
          "Create a ticket",
          "View my tickets",
          "View assigned tickets",
          "Manage ticket assignments",
          "Review pending approvals",
          "View ticket reports",
        ],
      },
    ],
  },
];

// -----------------------------------------------------------------------------
// Labels
// -----------------------------------------------------------------------------

const labels: NewTabDialogLabels = {
  dialogAriaLabel: "New tab",
  searchAriaLabel: "Search",
  searchPlaceholder: "Search pages…",
  escapeHint: "Esc",
  areasAriaLabel: "Business areas",
  pagesAriaLabel: "Pages",

  noMatchesMessage: (query) => `No pages match "${query}".`,

  noPagesInAreaMessage: "No pages in this area.",
  noAreasMessage: "Nothing to show yet.",

  pagesHeading: (count) => `Pages · ${count}`,
  actionsHeading: (count) => `Actions · ${count}`,

  plannedBadgeLabel: "Planned",
  openInNewTabLabel: "Open in a new tab",
  plannedLabel: "Planned",

  keyCapabilitiesHeading: "Key capabilities",
  plannedCapabilitiesHeading: "Planned capabilities",

  moreCapabilitiesLabel: (count) => `and ${count} more`,

  viewAllActionsLabel: (count) => `View all ${count}`,

  hideActionsLabel: "Hide the full action list",

  backLabel: "Back",
  closeLabel: "Close",
  openAPageTitle: "Open a page",
  businessAreasHeading: "Business areas",
};

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------

const meta = {
  title: "shared/ui/NewTabDialog",
  component: NewTabDialog,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof NewTabDialog>;

export default meta;

type Story = StoryObj<typeof NewTabDialog>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const WithTrigger: Story = {
  render: function WithTriggerStory() {
    const [open, setOpen] = useState(false);

    return (
      <div className="p-4">
        <Button onClick={() => setOpen(true)}>Open new tab</Button>

        {open ? (
          <NewTabDialog
            areas={areas}
            labels={labels}
            onOpen={() => setOpen(false)}
            onClose={() => setOpen(false)}
          />
        ) : null}
      </div>
    );
  },
};

export const NoAreas: Story = {
  args: {
    areas: [],
    labels,
    onOpen: () => {},
    onClose: () => {},
  },
};

export const WithPlannedPages: Story = {
  args: {
    areas: plannedAreas,
    labels,
    showPlanned: true,
    onOpen: () => {},
    onClose: () => {},
  },
};

export const WithCapabilitiesAndActions: Story = {
  args: {
    areas: capabilityAreas,
    labels,
    initialPageId: "it-ticket",
    onOpen: () => {},
    onClose: () => {},
  },
};
