import type { Meta, StoryObj } from "@storybook/react";
import { SidebarSearch } from "./sidebar-search";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const SIDEBAR_WIDTH = {
  expanded: "240px",
  collapsed: "56px",
} as const;

const LABELS = {
  triggerLabel: "Quick search",
  placeholder: "Quick search…",
};

const handleOpenSearch = () => {
  window.alert("Open quick search");
};

// -----------------------------------------------------------------------------
// Storybook Meta
// -----------------------------------------------------------------------------

const meta: Meta<typeof SidebarSearch> = {
  title: "shared/ui/SidebarSearch",
  component: SidebarSearch,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div style={{ width: SIDEBAR_WIDTH.expanded }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof SidebarSearch>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Default: Story = {
  args: {
    onOpen: handleOpenSearch,
    labels: LABELS,
  },
};

export const Collapsed: Story = {
  args: {
    ...Default.args,
    collapsed: true,
  },
  decorators: [
    (Story) => (
      <div style={{ width: SIDEBAR_WIDTH.collapsed }}>
        <Story />
      </div>
    ),
  ],
};
