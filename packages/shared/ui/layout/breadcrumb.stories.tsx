import type { Meta, StoryObj } from "@storybook/react";
import { Breadcrumb } from "./breadcrumb";

const meta: Meta<typeof Breadcrumb> = {
  title: "shared/ui/Breadcrumb",
  component: Breadcrumb,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof Breadcrumb>;

export const Default: Story = {
  args: {
    items: [{ label: "Archetype Group" }, { label: "IT Ticket" }],
    ariaLabel: "Breadcrumb",
    backLabel: "Back",
    forwardLabel: "Forward",
  },
};

export const WithNavigation: Story = {
  args: {
    ...Default.args,
    onBack: () => window.history.back(),
    onForward: () => window.history.forward(),
  },
};
