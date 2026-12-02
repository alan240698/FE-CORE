import { Ticket } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { NotificationsMenu } from "./notifications-menu";

// -----------------------------------------------------------------------------
// Fixtures
// -----------------------------------------------------------------------------

const labels = {
  dialogLabel: "Notifications",
  bellLabel: "Notifications",
  unreadAriaLabel: (count: number) => `Notifications, ${count} unread`,
  markAllReadLabel: "Mark all as read",
  unreadDotLabel: "Unread",
  emptyLabel: "You have no notifications.",
};

const meta = {
  title: "shared/ui/NotificationsMenu",
  component: NotificationsMenu,
  tags: ["autodocs"],
} satisfies Meta<typeof NotificationsMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Empty: Story = {
  args: {
    items: [],
    labels,
  },
};

export const WithUnread: Story = {
  args: {
    labels,
    items: [
      {
        id: "1",
        icon: Ticket,
        title: "New ticket assigned",
        body: "A ticket was assigned to you.",
        time: "2m ago",
        unread: true,
      },
      {
        id: "2",
        icon: Ticket,
        title: "Ticket resolved",
        body: "Your ticket was marked resolved.",
        time: "1h ago",
        unread: false,
      },
    ],
  },
};
