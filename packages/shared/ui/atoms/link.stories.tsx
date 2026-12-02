import type { Meta, StoryObj } from "@storybook/react";
import { Link, LINK_SIZES, LINK_VARIANTS } from "./link";

const meta = {
  title: "shared/ui/Link",
  component: Link,
  tags: ["autodocs"],
  argTypes: {
    variant: {
      control: "select",
      options: LINK_VARIANTS,
    },
    size: {
      control: "select",
      options: LINK_SIZES,
    },
    external: {
      control: "boolean",
    },
    disabled: {
      control: "boolean",
    },
  },
} satisfies Meta<typeof Link>;

export default meta;

type Story = StoryObj<typeof meta>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Default: Story = {
  args: {
    href: "#",
    children: "View details",
  },
};

export const Primary: Story = {
  args: {
    href: "#",
    variant: "primary",
    children: "Primary link",
  },
};

export const Muted: Story = {
  args: {
    href: "#",
    variant: "muted",
    children: "Muted link",
  },
};

export const Underline: Story = {
  args: {
    href: "#",
    variant: "underline",
    children: "Underlined link",
  },
};

export const External: Story = {
  args: {
    href: "https://archetype-group.com",
    external: true,
    children: "Archetype Group",
  },
};

export const Disabled: Story = {
  args: {
    href: "#",
    disabled: true,
    children: "Unavailable",
  },
};

export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-lg">
      {LINK_SIZES.map((size) => (
        <Link key={size} href="#" size={size}>
          {size.toUpperCase()} link
        </Link>
      ))}
    </div>
  ),
};

export const Variants: Story = {
  render: () => (
    <div className="flex flex-col items-start gap-md">
      {LINK_VARIANTS.map((variant) => (
        <Link key={variant} href="#" variant={variant}>
          {variant}
        </Link>
      ))}
    </div>
  ),
};

export const AsButton: Story = {
  args: {
    as: "button",
    children: "Button styled as link",
  },
};
