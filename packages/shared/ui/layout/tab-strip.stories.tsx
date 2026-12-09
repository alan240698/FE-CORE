import { House, Ticket } from "lucide-react";
import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { TabStrip } from "./tab-strip";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const INITIAL_TABS = [
  { id: "home", label: "Home", icon: House },
  { id: "it-ticket", label: "IT Ticket", icon: Ticket },
];

const STORY_LABELS = {
  ariaLabel: "Open tabs",
  scrollLeftLabel: "Scroll tabs left",
  scrollRightLabel: "Scroll tabs right",
  closeTabLabel: "Close tab (Delete)",
} as const;

const DECORATOR_HEIGHT = "48px";

// -----------------------------------------------------------------------------
// Storybook Meta
// -----------------------------------------------------------------------------

const meta: Meta<typeof TabStrip> = {
  title: "shared/ui/TabStrip",
  component: TabStrip,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
  },
  decorators: [
    (Story) => (
      <div style={{ height: DECORATOR_HEIGHT }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj<typeof TabStrip>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const Interactive: Story = {
  render: function InteractiveStory() {
    const [tabs, setTabs] = useState(INITIAL_TABS);
    const [activeId, setActiveId] = useState("home");

    const handleClose = (id: string) => {
      setTabs((currentTabs) =>
        currentTabs.length > 1 ? currentTabs.filter((tab) => tab.id !== id) : currentTabs,
      );
    };

    const handleContextActions = (tabId: string) => [
      {
        label: "Pin to sidebar",
        onSelect: () => window.alert(`Pin ${tabId}`),
      },
    ];

    return (
      <TabStrip
        tabs={tabs}
        activeId={activeId}
        onActivate={setActiveId}
        onClose={handleClose}
        contextActions={handleContextActions}
        {...STORY_LABELS}
      />
    );
  },
};
