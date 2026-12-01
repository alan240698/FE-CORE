import { House, Ticket } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { AppSidebar } from "./app-sidebar";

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
    brandName: "Archetype Group",
    productName: "Intranet portal",
    navItems: [
      { label: "Home", href: "/", icon: <House />, active: true },
      { label: "IT Ticket", href: "/it-ticket", icon: <Ticket />, external: true },
    ],
    userName: "Guest",
  },
};

export const WithSettingsButton: Story = {
  args: {
    ...Default.args,
    settingsLabel: "Settings",
    onSettingsClick: () => window.alert("Settings clicked"),
  },
};
