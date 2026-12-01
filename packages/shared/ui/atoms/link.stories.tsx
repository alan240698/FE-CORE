import type { Meta, StoryObj } from "@storybook/react";
import { Link } from "./link";

const meta: Meta<typeof Link> = {
  title: "shared/ui/Link",
  component: Link,
  tags: ["autodocs"],
  argTypes: {
    variant: { control: "select", options: ["default", "primary", "muted", "underline"] },
  },
};

export default meta;
type Story = StoryObj<typeof Link>;

export const Default: Story = {
  args: { href: "#", children: "View details" },
};

export const External: Story = {
  args: { href: "https://archetype-group.com", external: true, children: "Archetype Group" },
};

export const Disabled: Story = {
  args: { href: "#", disabled: true, children: "Unavailable" },
};
