import { House, Ticket } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { AppShell } from "./app-shell";

const meta: Meta<typeof AppShell> = {
  title: "shared/ui/AppShell",
  component: AppShell,
  tags: ["autodocs"],
  parameters: {
    // The full frame, not a small isolated control - render it at viewport size.
    layout: "fullscreen",
  },
};

export default meta;
type Story = StoryObj<typeof AppShell>;

export const Default: Story = {
  args: {
    brandName: "Archetype Group",
    productName: "Intranet portal",
    navItems: [
      { label: "Home", href: "/", icon: <House />, active: true },
      { label: "IT Ticket", href: "/it-ticket", icon: <Ticket />, external: true },
    ],
    userName: "Guest",
    notificationsLabel: "Notifications",
    children: <p>Page content goes here.</p>,
  },
};
