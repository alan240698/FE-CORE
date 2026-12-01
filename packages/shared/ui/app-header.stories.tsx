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
    notificationsLabel: "Notifications",
  },
};

export const WithLeftContent: Story = {
  args: {
    notificationsLabel: "Notifications",
    children: <span>Page title / breadcrumb goes here</span>,
  },
};
