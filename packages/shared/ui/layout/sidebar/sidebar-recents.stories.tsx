import { House, Ticket } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { SidebarRecents } from "./sidebar-recents";

const meta: Meta<typeof SidebarRecents> = {
  title: "shared/ui/SidebarRecents",
  component: SidebarRecents,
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
type Story = StoryObj<typeof SidebarRecents>;

export const WithItems: Story = {
  args: {
    label: "Recents",
    items: [
      { id: "it-ticket", label: "IT Ticket", icon: Ticket, onSelect: () => {} },
      { id: "home", label: "Home", icon: House, active: true, onSelect: () => {} },
    ],
  },
};

export const Empty: Story = {
  args: { label: "Recents", items: [] },
};
