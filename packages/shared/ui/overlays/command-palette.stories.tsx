import { House, LayoutGrid, Settings, Ticket, Users } from "lucide-react";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { CommandPalette, CommandPaletteTrigger } from "./command-palette";
import type { CommandPaletteItem } from "./command-palette";

// -----------------------------------------------------------------------------
// Fixtures
// -----------------------------------------------------------------------------

const ITEMS: CommandPaletteItem[] = [
  {
    id: "home",
    label: "Home",
    icon: <House />,
    group: "Pages",
    keywords: "dashboard overview",
  },
  {
    id: "it-ticket",
    label: "IT Ticket",
    caption: "ITSM / Service Desk",
    icon: <Ticket />,
    group: "Pages",
    keywords: "support issue request",
  },
];

const GROUPED_ITEMS: CommandPaletteItem[] = [
  ...ITEMS,
  {
    id: "users",
    label: "Users",
    caption: "User management",
    icon: <Users />,
    group: "Administration",
    keywords: "accounts members",
  },
  {
    id: "settings",
    label: "Settings",
    caption: "Application preferences",
    icon: <Settings />,
    group: "Administration",
    keywords: "configuration options",
  },
  {
    id: "modules",
    label: "Modules",
    caption: "Manage application modules",
    icon: <LayoutGrid />,
    group: "Administration",
    keywords: "features applications",
  },
];

const MANY_ITEMS: CommandPaletteItem[] = Array.from({ length: 30 }, (_, index) => ({
  id: `page-${index + 1}`,
  label: `Page ${index + 1}`,
  caption: `Example destination ${index + 1}`,
  group: index % 2 === 0 ? "Pages" : "Administration",
  keywords: `page destination example ${index + 1}`,
}));

// -----------------------------------------------------------------------------
// Labels
// -----------------------------------------------------------------------------

const LABELS = {
  dialogLabel: "Quick search",
  searchLabel: "Search",
  resultsLabel: "Results",
  placeholder: "Search pages…",
  emptyMessage: "Nothing matches.",
  escapeHint: "Esc",
};

const TRIGGER_LABELS = {
  triggerLabel: "Quick search",
  placeholder: "Quick search…",
};

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------

const meta = {
  title: "shared/ui/CommandPalette",
  component: CommandPalette,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
  },
} satisfies Meta<typeof CommandPalette>;

export default meta;

type Story = StoryObj<typeof CommandPalette>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const WithTrigger: Story = {
  render: function WithTriggerStory() {
    const [open, setOpen] = useState(false);

    return (
      <div className="w-64 p-4">
        <CommandPaletteTrigger
          onOpen={() => setOpen(true)}
          labels={TRIGGER_LABELS}
          shortcut="Ctrl K"
        />

        <CommandPalette
          open={open}
          onClose={() => setOpen(false)}
          items={ITEMS}
          onSelect={() => setOpen(false)}
          labels={LABELS}
        />
      </div>
    );
  },
};

export const CollapsedTrigger: Story = {
  render: function CollapsedTriggerStory() {
    const [open, setOpen] = useState(false);

    return (
      <div className="w-14 p-4">
        <CommandPaletteTrigger onOpen={() => setOpen(true)} labels={TRIGGER_LABELS} collapsed />

        <CommandPalette
          open={open}
          onClose={() => setOpen(false)}
          items={ITEMS}
          onSelect={() => setOpen(false)}
          labels={LABELS}
        />
      </div>
    );
  },
};

export const GroupedResults: Story = {
  // CommandPalette portals to document.body with `position: fixed`, so a story that
  // renders it already open bleeds across the WHOLE page when Storybook's autodocs
  // view stacks every story together - 3 such stories overlapping blanked out the
  // entire CommandPalette docs page. `!autodocs` keeps this viewable on its own story
  // canvas (sidebar) without joining that combined page.
  tags: ["!autodocs"],
  render: function GroupedResultsStory() {
    const [open, setOpen] = useState(true);

    return (
      <CommandPalette
        open={open}
        onClose={() => setOpen(false)}
        items={GROUPED_ITEMS}
        onSelect={() => setOpen(false)}
        labels={LABELS}
      />
    );
  },
};

export const EmptyResults: Story = {
  // See GroupedResults' own comment above.
  tags: ["!autodocs"],
  render: function EmptyResultsStory() {
    const [open, setOpen] = useState(true);

    return (
      <CommandPalette
        open={open}
        onClose={() => setOpen(false)}
        items={[]}
        onSelect={() => setOpen(false)}
        labels={LABELS}
      />
    );
  },
};

export const ManyResults: Story = {
  // See GroupedResults' own comment above.
  tags: ["!autodocs"],
  render: function ManyResultsStory() {
    const [open, setOpen] = useState(true);

    return (
      <CommandPalette
        open={open}
        onClose={() => setOpen(false)}
        items={MANY_ITEMS}
        onSelect={() => setOpen(false)}
        labels={LABELS}
      />
    );
  },
};
