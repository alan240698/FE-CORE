import type { Meta, StoryObj } from "@storybook/react";
import { Typography } from "./typography";

const meta: Meta<typeof Typography> = {
  title: "shared/ui/Typography",
  component: Typography,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: [
        "h1",
        "h2",
        "h3",
        "h4",
        "h5",
        "h6",
        "body",
        "lead",
        "large",
        "small",
        "muted",
        "caption",
        "overline",
      ],
    },
    tone: {
      control: "select",
      options: [
        "default",
        "muted",
        "primary",
        "secondary",
        "success",
        "warning",
        "error",
        "info",
        "inherit",
      ],
    },
  },
};

export default meta;
type Story = StoryObj<typeof Typography>;

export const Heading: Story = {
  args: { variant: "h1", children: "IT Ticket" },
};

export const Body: Story = {
  args: { variant: "body", children: "Build the real UI for this module here." },
};

export const Muted: Story = {
  args: { variant: "muted", children: "No tickets" },
};
