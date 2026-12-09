import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "../atoms/button";
import { Menu, MenuItem } from "./menu";
import type { MenuPoint } from "./menu";

// -----------------------------------------------------------------------------
// Meta
// -----------------------------------------------------------------------------

const meta = {
  title: "shared/ui/Menu",
  component: Menu,
  tags: ["autodocs"],
  parameters: {
    layout: "centered",
  },
} satisfies Meta<typeof Menu>;

export default meta;

type Story = StoryObj<typeof Menu>;

// -----------------------------------------------------------------------------
// Stories
// -----------------------------------------------------------------------------

export const AnchoredMenu: Story = {
  render: function AnchoredMenuStory() {
    const [open, setOpen] = useState(false);
    const anchorRef = useRef<HTMLDivElement>(null);

    return (
      <div ref={anchorRef}>
        <Button
          variant="outline"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          Open menu
        </Button>

        <Menu open={open} onClose={() => setOpen(false)} anchorRef={anchorRef} ariaLabel="Actions">
          <MenuItem onSelect={() => {}}>Rename</MenuItem>

          <MenuItem onSelect={() => {}}>Duplicate</MenuItem>

          <MenuItem danger onSelect={() => {}}>
            Delete
          </MenuItem>
        </Menu>
      </div>
    );
  },
};

export const WithDisabledItem: Story = {
  render: function WithDisabledItemStory() {
    const [open, setOpen] = useState(false);
    const anchorRef = useRef<HTMLDivElement>(null);

    return (
      <div ref={anchorRef}>
        <Button
          variant="outline"
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          Open menu
        </Button>

        <Menu
          open={open}
          onClose={() => setOpen(false)}
          anchorRef={anchorRef}
          ariaLabel="Document actions"
        >
          <MenuItem onSelect={() => {}}>Open</MenuItem>

          <MenuItem disabled onSelect={() => {}}>
            Download unavailable
          </MenuItem>

          <MenuItem onSelect={() => {}}>Share</MenuItem>
        </Menu>
      </div>
    );
  },
};

export const ContextMenu: Story = {
  render: function ContextMenuStory() {
    const [point, setPoint] = useState<MenuPoint | null>(null);

    return (
      <div
        className="flex h-64 w-80 items-center justify-center rounded-lg border border-dashed border-neutral-300"
        onContextMenu={(event) => {
          event.preventDefault();

          setPoint({
            x: event.clientX,
            y: event.clientY,
          });
        }}
      >
        <p className="text-sm text-neutral-500">Right-click here to open the context menu.</p>

        {point ? (
          <Menu open point={point} ariaLabel="Context actions" onClose={() => setPoint(null)}>
            <MenuItem onSelect={() => setPoint(null)}>Open</MenuItem>

            <MenuItem onSelect={() => setPoint(null)}>Copy</MenuItem>

            <MenuItem danger onSelect={() => setPoint(null)}>
              Delete
            </MenuItem>
          </Menu>
        ) : null}
      </div>
    );
  },
};
