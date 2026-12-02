import type { Meta, StoryObj } from "@storybook/react";
import { Avatar, AVATAR_SIZES, AVATAR_SHAPES, AVATAR_STATUSES } from "./avatar";

const AVATAR_FALLBACK = "J";

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------
const meta = {
  title: "shared/ui/Avatar",
  component: Avatar,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
  argTypes: {
    size: {
      control: "select",
      options: AVATAR_SIZES,
    },
    shape: {
      control: "select",
      options: AVATAR_SHAPES,
    },
    status: {
      control: "select",
      options: AVATAR_STATUSES,
    },
    statusLabel: {
      control: false,
    },
  },
} satisfies Meta<typeof Avatar>;

export default meta;

// -----------------------------------------------------------------------------
// Story
// -----------------------------------------------------------------------------
type Story = StoryObj<typeof meta>;

export const Fallback: Story = {
  args: {
    fallback: AVATAR_FALLBACK,
    size: "md",
    shape: "circle",
  },
};

export const WithStatus: Story = {
  args: {
    fallback: AVATAR_FALLBACK,
    size: "md",
    status: "online",
    statusLabel: () => "Online",
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      {AVATAR_SIZES.map((size) => (
        <div key={size} className="flex flex-col items-center gap-2">
          <Avatar fallback={AVATAR_FALLBACK} size={size} />
          <span className="text-xs text-neutral-500">{size}</span>
        </div>
      ))}
    </div>
  ),
};

export const Shapes: Story = {
  render: () => (
    <div className="flex items-center gap-6">
      {AVATAR_SHAPES.map((shape) => (
        <div key={shape} className="flex flex-col items-center gap-2">
          <Avatar fallback={AVATAR_FALLBACK} size="2xl" shape={shape} />
          <span className="text-xs text-neutral-500">{shape}</span>
        </div>
      ))}
    </div>
  ),
};

export const StatusVariants: Story = {
  render: () => (
    <div className="flex items-center gap-6">
      {AVATAR_STATUSES.map((status) => (
        <div key={status} className="flex flex-col items-center gap-2">
          <Avatar fallback={AVATAR_FALLBACK} size="lg" status={status} statusLabel={() => status} />
          <span className="text-xs text-neutral-500">{status}</span>
        </div>
      ))}
    </div>
  ),
};
