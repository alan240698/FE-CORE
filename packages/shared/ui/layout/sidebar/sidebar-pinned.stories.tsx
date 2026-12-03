import { House, Ticket } from "lucide-react";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { SidebarPinned } from "./sidebar-pinned";
import type { SidebarPinnedItem } from "./sidebar-pinned";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const SIDEBAR_WIDTH = "240px";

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

const INITIAL_ITEMS: SidebarPinnedItem[] = [
  {
    id: "home",
    label: "Home",
    icon: House,
    active: true,
    onSelect: () => {},
  },
  {
    id: "it-ticket",
    label: "IT Ticket",
    icon: Ticket,
    onSelect: () => {},
  },
];

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function moveItem(items: SidebarPinnedItem[], id: string, direction: -1 | 1): SidebarPinnedItem[] {
  const currentIndex = items.findIndex((item) => item.id === id);
  const targetIndex = currentIndex + direction;

  const isOutOfBounds = currentIndex === -1 || targetIndex < 0 || targetIndex >= items.length;

  if (isOutOfBounds) return items;

  const nextItems = [...items];
  const [movedItem] = nextItems.splice(currentIndex, 1);

  if (movedItem) {
    nextItems.splice(targetIndex, 0, movedItem);
  }

  return nextItems;
}

// -----------------------------------------------------------------------------
// Decorators
// -----------------------------------------------------------------------------

const SidebarDecorator = (Story: React.ComponentType) => (
  <div style={{ width: SIDEBAR_WIDTH }}>
    <Story />
  </div>
);

// -----------------------------------------------------------------------------
// Storybook Meta
// -----------------------------------------------------------------------------

const meta: Meta<typeof SidebarPinned> = {
  title: "shared/ui/SidebarPinned",
  component: SidebarPinned,
  tags: ["autodocs"],
  decorators: [SidebarDecorator],
};

export default meta;

type Story = StoryObj<typeof SidebarPinned>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Empty: Story = {
  args: {
    items: [],
    labels: LABELS,
  },
};

export const WithPins: Story = {
  render: function WithPinsStory() {
    const [items, setItems] = useState(INITIAL_ITEMS);

    const handleMove = (id: string, direction: -1 | 1) => {
      setItems((previous) => moveItem(previous, id, direction));
    };

    const handleUnpin = (id: string) => {
      setItems((previous) => previous.filter((item) => item.id !== id));
    };

    return (
      <SidebarPinned items={items} onMove={handleMove} onUnpin={handleUnpin} labels={LABELS} />
    );
  },
};
