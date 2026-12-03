import { House, Settings, Ticket } from "lucide-react";
import type { Meta, StoryObj } from "@storybook/react";
import { ShellSidebar } from "./shell-sidebar";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const SIDEBAR_WIDTH = {
  default: "240px",
  collapsed: "64px",
} as const;

const STORY_LABELS = {
  ariaLabel: "Pages",
} as const;

const noop = () => {};

// -----------------------------------------------------------------------------
// Story Data
// -----------------------------------------------------------------------------

const FLAT_SECTIONS = [
  {
    label: "",
    items: [
      {
        label: "Home",
        icon: <House />,
        active: true,
        onSelect: noop,
      },
      {
        label: "IT Ticket",
        icon: <Ticket />,
        onSelect: noop,
      },
    ],
  },
];

const GROUPED_SECTIONS = [
  {
    label: "Workspace",
    items: [
      {
        label: "Settings",
        icon: <Settings />,
        defaultOpen: true,
        children: [
          {
            label: "General",
            active: true,
            onSelect: noop,
          },
          {
            label: "Members",
            onSelect: noop,
          },
        ],
      },
    ],
  },
];

// -----------------------------------------------------------------------------
// Decorators
// -----------------------------------------------------------------------------

const DefaultWidthDecorator = (Story: React.ComponentType) => (
  <div style={{ width: SIDEBAR_WIDTH.default }}>
    <Story />
  </div>
);

const CollapsedWidthDecorator = (Story: React.ComponentType) => (
  <div style={{ width: SIDEBAR_WIDTH.collapsed }}>
    <Story />
  </div>
);

// -----------------------------------------------------------------------------
// Storybook Meta
// -----------------------------------------------------------------------------

const meta: Meta<typeof ShellSidebar> = {
  title: "shared/ui/ShellSidebar",
  component: ShellSidebar,
  tags: ["autodocs"],
  decorators: [DefaultWidthDecorator],
};

export default meta;

type Story = StoryObj<typeof ShellSidebar>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Flat: Story = {
  args: {
    ...STORY_LABELS,
    sections: FLAT_SECTIONS,
  },
};

export const WithGroup: Story = {
  args: {
    ...STORY_LABELS,
    sections: GROUPED_SECTIONS,
  },
};

export const Collapsed: Story = {
  args: {
    ...Flat.args,
    collapsed: true,
  },
  decorators: [CollapsedWidthDecorator],
};
