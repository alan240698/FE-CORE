import type { Meta, StoryObj } from "@storybook/react";
import { Button, BUTTON_VARIANTS, BUTTON_SIZES, BUTTON_TONES } from "./button";

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------

const meta = {
  title: "shared/ui/Button",
  component: Button,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
  argTypes: {
    variant: {
      control: "select",
      options: BUTTON_VARIANTS,
    },
    size: {
      control: "select",
      options: BUTTON_SIZES,
    },
    tone: {
      control: "select",
      options: BUTTON_TONES,
    },
    disabled: {
      control: "boolean",
    },
    loading: {
      control: "boolean",
    },
    fullWidth: {
      control: "boolean",
    },
    iconOnly: {
      control: "boolean",
    },
    icon: {
      control: false,
    },
    iconRight: {
      control: false,
    },
  },
} satisfies Meta<typeof Button>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Basic Stories
// -----------------------------------------------------------------------------

export const Primary: Story = {
  args: {
    variant: "primary",
    children: "Save",
  },
};

export const Secondary: Story = {
  args: {
    variant: "secondary",
    children: "Cancel",
  },
};

export const Outline: Story = {
  args: {
    variant: "outline",
    children: "View details",
  },
};

export const Ghost: Story = {
  args: {
    variant: "ghost",
    children: "Dismiss",
  },
};

export const Danger: Story = {
  args: {
    variant: "primary",
    tone: "error",
    children: "Delete",
  },
};

// -----------------------------------------------------------------------------
// Variant Stories
// -----------------------------------------------------------------------------

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {BUTTON_VARIANTS.map((variant) => (
        <Button key={variant} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Size Stories
// -----------------------------------------------------------------------------

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {BUTTON_SIZES.map((size) => (
        <Button key={size} size={size}>
          {size}
        </Button>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Tone Stories
// -----------------------------------------------------------------------------

export const Tones: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {BUTTON_TONES.map((tone) => (
        <Button key={tone} tone={tone}>
          {tone}
        </Button>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// State Stories
// -----------------------------------------------------------------------------

export const Loading: Story = {
  args: {
    variant: "primary",
    children: "Saving",
    loading: true,
  },
};

export const Disabled: Story = {
  args: {
    variant: "primary",
    children: "Save",
    disabled: true,
  },
};

export const FullWidth: Story = {
  render: () => (
    <div className="w-80">
      <Button fullWidth>Full width button</Button>
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Icon Stories
// -----------------------------------------------------------------------------

export const WithIcon: Story = {
  args: {
    children: "Add item",
    icon: <span aria-hidden="true">+</span>,
  },
};

export const WithRightIcon: Story = {
  args: {
    children: "Continue",
    iconRight: <span aria-hidden="true">→</span>,
  },
};

export const IconOnly: Story = {
  args: {
    iconOnly: true,
    icon: <span aria-hidden="true">+</span>,
    "aria-label": "Add item",
  },
};
