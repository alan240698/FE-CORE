import type { Meta, StoryObj } from "@storybook/react";
import {
  Box,
  BOX_DISPLAYS,
  BOX_PADDINGS,
  BOX_RADII,
  BOX_SHADOWS,
  BOX_BACKGROUNDS,
  BOX_BORDER_COLORS,
  BOX_BORDER_WIDTHS,
} from "./box";

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------

const meta = {
  title: "shared/ui/Box",
  component: Box,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
  argTypes: {
    display: {
      control: "select",
      options: BOX_DISPLAYS,
    },
    padding: {
      control: "select",
      options: BOX_PADDINGS,
    },
    paddingX: {
      control: "select",
      options: BOX_PADDINGS,
    },
    paddingY: {
      control: "select",
      options: BOX_PADDINGS,
    },
    radius: {
      control: "select",
      options: BOX_RADII,
    },
    shadow: {
      control: "select",
      options: BOX_SHADOWS,
    },
    background: {
      control: "select",
      options: BOX_BACKGROUNDS,
    },
    borderColor: {
      control: "select",
      options: BOX_BORDER_COLORS,
    },
    borderWidth: {
      control: "select",
      options: BOX_BORDER_WIDTHS,
    },
  },
} satisfies Meta<typeof Box>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Basic Stories
// -----------------------------------------------------------------------------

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
    children: "Rendered as a section, with a border and shadow",
  },
};

// -----------------------------------------------------------------------------
// Display Stories
// -----------------------------------------------------------------------------

export const Displays: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {BOX_DISPLAYS.map((display) => (
        <Box key={display} display={display} padding="md" background="neutral-100" radius="md">
          {display}
        </Box>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Padding Stories
// -----------------------------------------------------------------------------

export const Paddings: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {BOX_PADDINGS.map((padding) => (
        <Box key={padding} padding={padding} background="neutral-100" radius="md">
          {padding}
        </Box>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Radius Stories
// -----------------------------------------------------------------------------

export const Radii: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {BOX_RADII.map((radius) => (
        <Box key={radius} padding="md" radius={radius} background="neutral-100">
          {radius}
        </Box>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Shadow Stories
// -----------------------------------------------------------------------------

export const Shadows: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-6 p-4">
      {BOX_SHADOWS.map((shadow) => (
        <Box key={shadow} padding="lg" radius="md" background="white" shadow={shadow}>
          {shadow}
        </Box>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Background Stories
// -----------------------------------------------------------------------------

export const Backgrounds: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {BOX_BACKGROUNDS.map((background) => (
        <Box key={background} padding="md" radius="md" background={background}>
          <span
            className={
              background === "neutral-900" || background === "primary" ? "text-white" : undefined
            }
          >
            {background}
          </span>
        </Box>
      ))}
    </div>
  ),
};

// -----------------------------------------------------------------------------
// Border Stories
// -----------------------------------------------------------------------------

export const Borders: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-4">
      {BOX_BORDER_WIDTHS.map((borderWidth) => (
        <Box
          key={borderWidth}
          padding="md"
          radius="md"
          borderWidth={borderWidth}
          borderColor="neutral-300"
        >
          {borderWidth}
        </Box>
      ))}
    </div>
  ),
};
