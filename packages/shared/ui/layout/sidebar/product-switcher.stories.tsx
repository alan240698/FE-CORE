import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { ProductSwitcher } from "./product-switcher";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const STORY_LAYOUT = {
  width: "240px",
} as const;

const INITIAL_CURRENT_ID = "home";

const STORY_PRODUCTS = [
  { id: "home", name: "Intranet portal" },
  { id: "it-ticket", name: "IT Ticket" },
];

const STORY_PROPS = {
  brand: "Archetype Group",
  menuLabel: "Products",
} as const;

// -----------------------------------------------------------------------------
// Storybook Meta
// -----------------------------------------------------------------------------

const meta: Meta<typeof ProductSwitcher> = {
  title: "shared/ui/ProductSwitcher",
  component: ProductSwitcher,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div style={STORY_LAYOUT}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof ProductSwitcher>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Default: Story = {
  render: function DefaultStory() {
    const [currentId, setCurrentId] = useState(INITIAL_CURRENT_ID);

    return (
      <ProductSwitcher
        {...STORY_PROPS}
        products={STORY_PRODUCTS}
        currentId={currentId}
        onChange={setCurrentId}
      />
    );
  },
};
