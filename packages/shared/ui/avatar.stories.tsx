import type { Meta, StoryObj } from "@storybook/react";
import { Avatar } from "./avatar";

const meta: Meta<typeof Avatar> = {
  title: "shared/ui/Avatar",
  component: Avatar,
  tags: ["autodocs"],
  argTypes: {
    size: { control: "select", options: ["xs", "sm", "md", "lg", "xl", "2xl"] },
    status: { control: "select", options: [undefined, "online", "offline", "away", "busy"] },
  },
};

export default meta;
type Story = StoryObj<typeof Avatar>;

export const Fallback: Story = {
  args: { fallback: "J", size: "md" },
};

export const WithStatus: Story = {
  args: { fallback: "J", size: "md", status: "online" },
};
