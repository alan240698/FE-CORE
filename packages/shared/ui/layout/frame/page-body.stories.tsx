import type { Meta, StoryObj } from "@storybook/react";
import { PageBody } from "./page-body";

const meta: Meta<typeof PageBody> = {
  title: "shared/ui/PageBody",
  component: PageBody,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
};

export default meta;
type Story = StoryObj<typeof PageBody>;

export const WithTitle: Story = {
  args: {
    title: "Home",
    subtitle: "Welcome back.",
    children: <p>Page content goes here.</p>,
  },
};

export const Bare: Story = {
  args: {
    children: <p>Page content goes here.</p>,
  },
};
