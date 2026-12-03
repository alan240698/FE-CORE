import { House, Ticket } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { AppFrame } from "./app-frame";
import { AppHeader } from "./app-header";
import { AppSidebar } from "./app-sidebar";
import { PageBody } from "./page-body";
import { ShellSidebar } from "../sidebar/shell-sidebar";
import { SidebarAccount } from "../sidebar/sidebar-account";

const meta: Meta<typeof AppFrame> = {
  title: "shared/ui/AppFrame",
  component: AppFrame,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof AppFrame>;

export const Default: Story = {
  args: {
    sidebarDialogLabel: "Primary navigation",
    sidebar: (
      <AppSidebar ariaLabel="Primary navigation" account={<SidebarAccount name="Guest" />}>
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
      </AppSidebar>
    ),
    header: <AppHeader newTabLabel="Open new tab" openNavigationLabel="Open navigation" />,
    children: <PageBody title="Home">Page content goes here.</PageBody>,
  },
};
