import { House, Settings, Ticket } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { ShellSidebar } from "./shell-sidebar";

const meta: Meta<typeof ShellSidebar> = {
  title: "shared/ui/ShellSidebar",
  component: ShellSidebar,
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
type Story = StoryObj<typeof ShellSidebar>;

export const Flat: Story = {
  args: {
    ariaLabel: "Pages",
    sections: [
      {
        label: "",
        items: [
          { label: "Home", icon: <House />, active: true, onSelect: () => {} },
          { label: "IT Ticket", icon: <Ticket />, onSelect: () => {} },
        ],
      },
    ],
  },
};

export const WithGroup: Story = {
  args: {
    ariaLabel: "Pages",
    sections: [
      {
        label: "Workspace",
        items: [
          {
            label: "Settings",
            icon: <Settings />,
            defaultOpen: true,
            children: [
              { label: "General", active: true, onSelect: () => {} },
              { label: "Members", onSelect: () => {} },
            ],
          },
        ],
      },
    ],
  },
};

export const Collapsed: Story = {
  args: { ...Flat.args, collapsed: true },
  decorators: [
    (Story) => (
      <div style={{ width: "64px" }}>
        <Story />
      </div>
    ),
  ],
};
