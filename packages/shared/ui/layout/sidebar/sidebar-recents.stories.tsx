import { House, Ticket } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { SidebarRecents } from "./sidebar-recents";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const SIDEBAR_WIDTH = "240px";

const LABELS = {
  section: "Recents",
};

const RECENT_ITEMS = [
  {
    id: "it-ticket",
    label: "IT Ticket",
    icon: Ticket,
    onSelect: () => {},
  },
  {
    id: "home",
    label: "Home",
    icon: House,
    active: true,
    onSelect: () => {},
  },
];

// -----------------------------------------------------------------------------
// Storybook Meta
// -----------------------------------------------------------------------------

const meta: Meta<typeof SidebarRecents> = {
  title: "shared/ui/SidebarRecents",
  component: SidebarRecents,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div style={{ width: SIDEBAR_WIDTH }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof SidebarRecents>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const WithItems: Story = {
  args: {
    label: LABELS.section,
    items: RECENT_ITEMS,
  },
};

export const Empty: Story = {
  args: {
    label: LABELS.section,
    items: [],
  },
};
