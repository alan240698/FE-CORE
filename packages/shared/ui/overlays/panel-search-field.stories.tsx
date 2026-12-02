import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { PanelSearchField } from "./panel-search-field";

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------

const meta = {
  title: "shared/ui/PanelSearchField",
  component: PanelSearchField,
  tags: ["autodocs"],
} satisfies Meta<typeof PanelSearchField>;

export default meta;

type Story = StoryObj<typeof PanelSearchField>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const WithShortcut: Story = {
  render: function WithShortcutStory() {
    const [value, setValue] = useState("");

    return (
      <PanelSearchField
        aria-label="Search"
        placeholder="Search..."
        value={value}
        onChange={(event) => setValue(event.target.value)}
        shortcut={["Esc"]}
      />
    );
  },
};
