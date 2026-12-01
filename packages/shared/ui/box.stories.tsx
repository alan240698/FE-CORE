import type { Meta, StoryObj } from "@storybook/react";
import { Box } from "./box";

const meta: Meta<typeof Box> = {
  title: "shared/ui/Box",
  component: Box,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof Box>;

export const Default: Story = {
  args: {
    padding: "md",
    radius: "lg",
    background: "neutral-100",
    children: "A generic polymorphic container",
  },
};

export const AsSection: Story = {
  args: {
    as: "section",
    padding: "lg",
    radius: "xl",
    shadow: "md",
    borderWidth: "1",
    borderColor: "neutral-200",
    children: "Rendered as a <section>, with a border and shadow",
  },
};
