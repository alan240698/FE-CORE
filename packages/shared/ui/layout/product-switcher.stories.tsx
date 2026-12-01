import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { ProductSwitcher } from "./product-switcher";

const meta: Meta<typeof ProductSwitcher> = {
  title: "shared/ui/ProductSwitcher",
  component: ProductSwitcher,
  tags: ["autodocs"],
  decorators: [
    (Story) => (
      <div style={{ width: "240px" }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ProductSwitcher>;

export const Default: Story = {
  render: function DefaultStory() {
    const [currentId, setCurrentId] = useState("home");
    return (
      <ProductSwitcher
        brand="Archetype Group"
        products={[
          { id: "home", name: "Intranet portal" },
          { id: "it-ticket", name: "IT Ticket" },
        ]}
        currentId={currentId}
        onChange={setCurrentId}
        menuLabel="Products"
        switcherAriaLabel={(name) => `Product: ${name}`}
      />
    );
  },
};
