import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { PanelSearchField } from "./panel-search-field";

const meta: Meta<typeof PanelSearchField> = {
  title: "shared/ui/PanelSearchField",
  component: PanelSearchField,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof PanelSearchField>;

export const WithShortcut: Story = {
  render: function WithShortcutStory() {
    const [value, setValue] = useState("");
    return (
      <PanelSearchField
        aria-label="Search"
        placeholder="Search…"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        shortcut={["Esc"]}
      />
    );
  },
};
