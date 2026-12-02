import { House, LayoutGrid, Ticket } from "lucide-react";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "../atoms/button";
import { NewTabDialog } from "./new-tab-dialog";
import type { NewTabArea } from "./new-tab-dialog";

const AREAS: NewTabArea[] = [
  {
    id: "core",
    label: "Business areas",
    icon: LayoutGrid,
    pages: [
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
    ],
  },
];

const LABELS = {
  dialogAriaLabel: "New tab",
  searchAriaLabel: "Search",
  searchPlaceholder: "Search pages…",
  escapeHint: "Esc",
  areasAriaLabel: "Business areas",
  pagesAriaLabel: "Pages",
  noMatchesMessage: (query: string) => `No pages match "${query}".`,
  noPagesInAreaMessage: "No pages in this area.",
  noAreasMessage: "Nothing to show yet.",
  pagesHeading: (count: number) => `Pages · ${count}`,
  actionsHeading: (count: number) => `Actions · ${count}`,
  plannedBadgeLabel: "Planned",
  openInNewTabLabel: "Open in a new tab",
  plannedLabel: "Planned",
  keyCapabilitiesHeading: "Key capabilities",
  plannedCapabilitiesHeading: "Planned capabilities",
  moreCapabilitiesLabel: (count: number) => `and ${count} more`,
  viewAllActionsLabel: (count: number) => `View all ${count}`,
  hideActionsLabel: "Hide the full action list",
  backLabel: "Back",
  closeLabel: "Close",
  openAPageTitle: "Open a page",
  businessAreasHeading: "Business areas",
};

const meta: Meta<typeof NewTabDialog> = {
  title: "shared/ui/NewTabDialog",
  component: NewTabDialog,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof NewTabDialog>;

export const WithTrigger: Story = {
  render: function WithTriggerStory() {
    const [open, setOpen] = useState(false);
    return (
      <div style={{ padding: "16px" }}>
        <Button onClick={() => setOpen(true)}>Open new tab</Button>
        {open ? (
          <NewTabDialog
            areas={AREAS}
            onOpen={() => setOpen(false)}
            onClose={() => setOpen(false)}
            labels={LABELS}
          />
        ) : null}
      </div>
    );
  },
};

/** `areas` has nothing to list yet (e.g. catalog data still loading) - explicit
 * feedback instead of a silently blank dialog. */
export const NoAreas: Story = {
  args: {
    areas: [],
    labels: LABELS,
    onOpen: () => {},
    onClose: () => {},
  },
};
