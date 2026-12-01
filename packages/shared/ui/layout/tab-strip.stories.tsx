import { House, Ticket } from "lucide-react";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { TabStrip } from "./tab-strip";

const meta: Meta<typeof TabStrip> = {
  title: "shared/ui/TabStrip",
  component: TabStrip,
  tags: ["autodocs"],
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div style={{ height: "48px" }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof TabStrip>;

export const Interactive: Story = {
  render: function InteractiveStory() {
    const [tabs, setTabs] = useState([
      { id: "home", label: "Home", icon: House },
      { id: "it-ticket", label: "IT Ticket", icon: Ticket },
    ]);
    const [activeId, setActiveId] = useState("home");
    return (
      <TabStrip
        tabs={tabs}
        activeId={activeId}
        onActivate={setActiveId}
        onClose={(id) =>
          setTabs((prev) => (prev.length > 1 ? prev.filter((tab) => tab.id !== id) : prev))
        }
        contextActions={(tabId) => [
          { label: "Pin to sidebar", onSelect: () => window.alert(`Pin ${tabId}`) },
        ]}
        ariaLabel="Open tabs"
        scrollLeftLabel="Scroll tabs left"
        scrollRightLabel="Scroll tabs right"
        closeTabLabel={(label) => `Close ${label}`}
      />
    );
  },
};
