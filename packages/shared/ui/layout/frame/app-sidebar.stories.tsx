import { House, Ticket } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { AppSidebar } from "./app-sidebar";
import { ShellSidebar } from "../sidebar/shell-sidebar";
import { SidebarAccount } from "../sidebar/sidebar-account";

const meta: Meta<typeof AppSidebar> = {
  title: "shared/ui/AppSidebar",
  component: AppSidebar,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div style={{ height: "600px" }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof AppSidebar>;

export const Default: Story = {
  args: {
    ariaLabel: "Primary navigation",
    account: <SidebarAccount name="Guest" />,
    children: (
      <ShellSidebar
        ariaLabel="Pages"
        sections={[
          {
            label: "",
            items: [
              { label: "Home", icon: <House />, active: true, onSelect: () => {} },
              { label: "IT Ticket", icon: <Ticket />, onSelect: () => {} },
            ],
          },
        ]}
      />
    ),
  },
};
