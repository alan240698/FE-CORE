import type { Meta, StoryObj } from "@storybook/react";
import {
  Typography,
  TYPOGRAPHY_ALIGNS,
  TYPOGRAPHY_SIZES,
  TYPOGRAPHY_TONES,
  TYPOGRAPHY_VARIANTS,
  TYPOGRAPHY_WEIGHTS,
} from "./typography";

const meta = {
  title: "shared/ui/Typography",
  component: Typography,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: TYPOGRAPHY_VARIANTS,
    },
    size: {
      control: "select",
      options: TYPOGRAPHY_SIZES,
    },
    weight: {
      control: "select",
      options: TYPOGRAPHY_WEIGHTS,
    },
    align: {
      control: "select",
      options: TYPOGRAPHY_ALIGNS,
    },
    tone: {
      control: "select",
      options: TYPOGRAPHY_TONES,
    },
    truncate: {
      control: "boolean",
    },
    italic: {
      control: "boolean",
    },
    mono: {
      control: "boolean",
    },
    as: {
      control: false,
    },
  },
} satisfies Meta<typeof Typography>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Basic
// -----------------------------------------------------------------------------

export const Heading: Story = {
  args: {
    variant: "h1",
    children: "IT Ticket",
  },
};

export const Body: Story = {
  args: {
    variant: "body",
    children: "Build the real UI for this module here.",
  },
};

export const Muted: Story = {
  args: {
    variant: "muted",
    children: "No tickets",
  },
};

// -----------------------------------------------------------------------------
// Variants
// -----------------------------------------------------------------------------

export const Variants: Story = {
  render: () => (
    <div className="flex flex-col gap-md">
      {TYPOGRAPHY_VARIANTS.map((variant) => (
        <Typography key={variant} variant={variant}>
          {`${variant}: The quick brown fox jumps over the lazy dog.`}
        </Typography>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Sizes and weights
// -----------------------------------------------------------------------------

export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-md">
      {TYPOGRAPHY_SIZES.map((size) => (
        <Typography key={size} size={size}>
          {`${size}: Typography size preview`}
        </Typography>
      ))}
    </div>
  ),
};

export const Weights: Story = {
  render: () => (
    <div className="flex flex-col gap-md">
      {TYPOGRAPHY_WEIGHTS.map((weight) => (
        <Typography key={weight} weight={weight}>
          {`${weight}: Typography weight preview`}
        </Typography>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Colors and alignment
// -----------------------------------------------------------------------------

export const Tones: Story = {
  render: () => (
    <div className="flex flex-col gap-md">
      {TYPOGRAPHY_TONES.map((tone) => (
        <Typography key={tone} tone={tone}>
          {`${tone}: Typography tone preview`}
        </Typography>
      ))}
    </div>
  ),
};

export const Alignments: Story = {
  render: () => (
    <div className="flex flex-col gap-md">
      {TYPOGRAPHY_ALIGNS.map((align) => (
        <div key={align} className="w-full border border-neutral-200 p-sm">
          <Typography align={align}>{`${align}: Typography alignment preview`}</Typography>
        </div>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Utilities
// -----------------------------------------------------------------------------

export const Truncated: Story = {
  render: () => (
    <div className="w-64">
      <Typography truncate>
        This is a very long text that should be truncated when it exceeds the available width of its
        container.
      </Typography>
    </div>
  ),
};

export const Monospace: Story = {
  args: {
    mono: true,
    children: "USR-2026-000123",
  },
};

export const Italic: Story = {
  args: {
    italic: true,
    children: "This text is italic.",
  },
};

// -----------------------------------------------------------------------------
// Polymorphic
// -----------------------------------------------------------------------------

export const SemanticOverride: Story = {
  args: {
    variant: "h2",
    as: "h1",
    children: "H1 element with H2 visual styling",
  },
};
