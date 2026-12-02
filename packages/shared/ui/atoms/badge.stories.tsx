import type { Meta, StoryObj } from "@storybook/react";
import { Badge, BADGE_VARIANTS, BADGE_TONES, BADGE_SHAPES, BADGE_SIZES } from "./badge";

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------

const meta = {
  title: "shared/ui/Badge",
  component: Badge,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
  argTypes: {
    variant: {
      control: "select",
      options: BADGE_VARIANTS,
    },
    tone: {
      control: "select",
      options: BADGE_TONES,
    },
    shape: {
      control: "select",
      options: BADGE_SHAPES,
    },
    size: {
      control: "select",
      options: BADGE_SIZES,
    },
    dot: {
      control: "boolean",
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Basic Stories
// -----------------------------------------------------------------------------

export const Default: Story = {
  args: {
    children: "Planned",
  },
};

export const WithDot: Story = {
  args: {
    tone: "success",
    dot: true,
    children: "Active",
  },
};

// -----------------------------------------------------------------------------
// Variant Stories
// -----------------------------------------------------------------------------

export const Variants: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {BADGE_VARIANTS.map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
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
      {BADGE_TONES.map((tone) => (
        <Badge key={tone} tone={tone}>
          {tone}
        </Badge>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Shape Stories
// -----------------------------------------------------------------------------

export const Shapes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {BADGE_SHAPES.map((shape) => (
        <Badge key={shape} shape={shape}>
          {shape}
        </Badge>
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
      {BADGE_SIZES.map((size) => (
        <Badge key={size} size={size}>
          {size}
        </Badge>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Dot Stories
// -----------------------------------------------------------------------------

export const ToneWithDot: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {BADGE_TONES.map((tone) => (
        <Badge key={tone} tone={tone} dot>
          {tone}
        </Badge>
      ))}
    </div>
  ),
};
