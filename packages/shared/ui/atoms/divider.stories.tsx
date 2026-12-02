import type { Meta, StoryObj } from "@storybook/react";
import { Divider, DIVIDER_ORIENTATIONS, DIVIDER_VARIANTS } from "./divider";

const meta = {
  title: "shared/ui/Divider",
  component: Divider,
  tags: ["autodocs"],
  argTypes: {
    orientation: {
      control: "select",
      options: DIVIDER_ORIENTATIONS,
    },
    variant: {
      control: "select",
      options: DIVIDER_VARIANTS,
    },
    label: {
      control: "text",
    },
  },
} satisfies Meta<typeof Divider>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Horizontal: Story = {
  args: {
    orientation: "horizontal",
  },
};

export const WithLabel: Story = {
  args: {
    orientation: "horizontal",
    label: "OR",
  },
};

export const Vertical: Story = {
  args: {
    orientation: "vertical",
  },
  decorators: [
    (Story) => (
      <div style={{ height: "48px" }}>
        <Story />
      </div>
    ),
  ],
};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-col gap-lg">
      {DIVIDER_VARIANTS.map((variant) => (
        <div key={variant}>
          <p className="mb-xs text-sm text-neutral-500">{variant}</p>
          <Divider variant={variant} />
        </div>
      ))}
    </div>
  ),
};
