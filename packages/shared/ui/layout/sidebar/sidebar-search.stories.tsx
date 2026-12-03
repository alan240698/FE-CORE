import type { Meta, StoryObj } from "@storybook/react";
import { SidebarSearch } from "./sidebar-search";

const LABELS = { triggerLabel: "Quick search", placeholder: "Quick search…" };

const meta: Meta<typeof SidebarSearch> = {
  title: "shared/ui/SidebarSearch",
  component: SidebarSearch,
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
type Story = StoryObj<typeof SidebarSearch>;

export const Default: Story = {
  args: { onOpen: () => window.alert("Open quick search"), labels: LABELS },
};

export const Collapsed: Story = {
  args: { ...Default.args, collapsed: true },
  decorators: [
    (Story) => (
      <div style={{ width: "56px" }}>
        <Story />
      </div>
    ),
  ],
};
