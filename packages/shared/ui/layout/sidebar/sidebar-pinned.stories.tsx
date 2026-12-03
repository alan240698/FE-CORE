import { House, Ticket } from "lucide-react";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { SidebarPinned } from "./sidebar-pinned";
import type { SidebarPinnedItem } from "./sidebar-pinned";

const LABELS = {
  heading: "Pinned",
  emptyMessage: "Nothing pinned yet. Right-click a tab to pin it.",
  sectionAriaLabel: "Pinned pages",
  editLabel: "Edit",
  doneEditingLabel: "Done",
  moveUpLabel: (label: string) => `Move up: ${label}`,
  moveDownLabel: (label: string) => `Move down: ${label}`,
  unpinLabel: (label: string) => `Unpin: ${label}`,
};

const meta: Meta<typeof SidebarPinned> = {
  title: "shared/ui/SidebarPinned",
  component: SidebarPinned,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div style={{ width: "240px" }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof SidebarPinned>;

export const Empty: Story = {
  args: { items: [], labels: LABELS },
};

export const WithPins: Story = {
  render: function WithPinsStory() {
    const [items, setItems] = useState<SidebarPinnedItem[]>([
      { id: "home", label: "Home", icon: House, active: true, onSelect: () => {} },
      { id: "it-ticket", label: "IT Ticket", icon: Ticket, onSelect: () => {} },
    ]);
    const move = (id: string, by: -1 | 1) =>
      setItems((prev) => {
        const index = prev.findIndex((item) => item.id === id);
        const target = index + by;
        if (target < 0 || target >= prev.length) return prev;
        const next = [...prev];
        const [moved] = next.splice(index, 1);
        if (moved) next.splice(target, 0, moved);
        return next;
      });
    return (
      <SidebarPinned
        items={items}
        onMove={move}
        onUnpin={(id) => setItems((prev) => prev.filter((item) => item.id !== id))}
        labels={LABELS}
      />
    );
  },
};
