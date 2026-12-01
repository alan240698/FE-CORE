import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import { Button } from "../atoms/button";
import { Menu, MenuItem } from "./menu";

const meta: Meta<typeof Menu> = {
  title: "shared/ui/Menu",
  component: Menu,
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof Menu>;

export const AnchoredMenu: Story = {
  render: function AnchoredMenuStory() {
    const [open, setOpen] = useState(false);
    const anchorRef = useRef<HTMLDivElement>(null);
    return (
      <div ref={anchorRef}>
        <Button variant="outline" onClick={() => setOpen((v) => !v)}>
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
