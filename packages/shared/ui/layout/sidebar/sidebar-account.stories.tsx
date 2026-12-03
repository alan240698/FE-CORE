import { Settings } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "../../atoms/button";
import { SidebarAccount } from "./sidebar-account";

const meta: Meta<typeof SidebarAccount> = {
  title: "shared/ui/SidebarAccount",
  component: SidebarAccount,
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
type Story = StoryObj<typeof SidebarAccount>;

export const Default: Story = {
  args: { name: "Guest" },
};

export const WithSubtitleAndActions: Story = {
  args: {
    name: "Nguyen Van A",
    subtitle: "IT Department",
    actions: (
      <Button
        variant="ghost"
        iconOnly
        icon={<Settings />}
        aria-label="Settings"
        className="h-6 w-6 rounded-md text-neutral-400"
      />
    ),
  },
};
