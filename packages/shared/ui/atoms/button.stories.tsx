import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "./button";

// Updated 2026-12-01 for the new polymorphic Button (ported from the Archetype Group
// Design System mockup) - "danger" was never a `variant`, it is now `tone="error"`
// layered on top of any variant (see button.tsx's own doc comment).
const meta: Meta<typeof Button> = {
  title: "shared/ui/Button",
  component: Button,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: ["primary", "secondary", "outline", "subtle", "ghost", "neutral-flat"],
    },
    size: { control: "select", options: ["sm", "md", "lg"] },
    tone: { control: "select", options: ["default", "success", "warning", "error"] },
  },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: { variant: "primary", children: "Save" },
};

export const Secondary: Story = {
  args: { variant: "secondary", children: "Cancel" },
};

export const Outline: Story = {
  args: { variant: "outline", children: "View details" },
};

export const Ghost: Story = {
  args: { variant: "ghost", children: "Dismiss" },
};

export const Danger: Story = {
  args: { variant: "primary", tone: "error", children: "Delete" },
};

export const Loading: Story = {
  args: { variant: "primary", children: "Saving", loading: true },
};

export const Disabled: Story = {
  args: { variant: "primary", children: "Save", disabled: true },
};
