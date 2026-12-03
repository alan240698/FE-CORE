import type { Meta, StoryObj } from "@storybook/react";
import { AppHeader } from "./app-header";

const meta: Meta<typeof AppHeader> = {
  title: "shared/ui/AppHeader",
  component: AppHeader,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof AppHeader>;

export const Empty: Story = {
  args: {
    newTabLabel: "Open new tab",
    openNavigationLabel: "Open navigation",
  },
};

export const WithLeftContent: Story = {
  args: {
    newTabLabel: "Open new tab",
    openNavigationLabel: "Open navigation",
    children: <span>Tab strip / breadcrumb goes here</span>,
  },
};

export const WithNewTabButton: Story = {
  args: {
    ...WithLeftContent.args,
    onNewTab: () => window.alert("New tab"),
  },
};
