import { House, Ticket } from "lucide-react";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { CommandPalette, CommandPaletteTrigger } from "./command-palette";
import type { CommandPaletteItem } from "./command-palette";

const ITEMS: CommandPaletteItem[] = [
  { id: "home", label: "Home", icon: <House />, group: "Pages" },
  { id: "it-ticket", label: "IT Ticket", icon: <Ticket />, group: "Pages" },
];

const LABELS = {
  dialogLabel: "Quick search",
  searchLabel: "Search",
  resultsLabel: "Results",
  placeholder: "Search pages…",
  emptyMessage: "Nothing matches.",
  escapeHint: "Esc",
};

const TRIGGER_LABELS = { triggerLabel: "Quick search", placeholder: "Quick search…" };

const meta: Meta<typeof CommandPalette> = {
  title: "shared/ui/CommandPalette",
  component: CommandPalette,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof CommandPalette>;

export const WithTrigger: Story = {
  render: function WithTriggerStory() {
    const [open, setOpen] = useState(false);
    return (
      <div style={{ width: "256px", padding: "16px" }}>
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
      <div style={{ width: "56px", padding: "16px" }}>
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
