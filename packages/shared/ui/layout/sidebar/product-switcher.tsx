"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useRef, useState } from "react";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { Menu, MenuItem } from "../../overlays/menu";
import { Typography } from "../../atoms/typography";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01), with 2
// deliberate changes: `next/image` -> plain `<img>` (this package stays Next.js-free,
// same reasoning as avatar.tsx's own doc comment), and `logoSrc` is optional (no
// placeholder logo asset exists yet - omit it rather than invent one). Every visible
// string is a required prop (.claude/rules/general.md #3).

export interface ProductOption {
  id: string;
  name: string;
}

export interface ProductSwitcherProps {
  /** The organisation shown under the product name. */
  brand: string;
  logoSrc?: string;
  products: ProductOption[];
  currentId: string;
  onChange: (id: string) => void;
  /** Accessible name of the dropdown menu, e.g. "Products". */
  menuLabel: string;
}

/** The header of the sidebar: the product in use, and a list to switch to another one. */
export function ProductSwitcher({
  brand,
  logoSrc,
  products,
  currentId,
  onChange,
  menuLabel,
}: ProductSwitcherProps) {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const product = products.find((item) => item.id === currentId) ?? products[0];
  // Explicit behaviour for an empty `products` array (e.g. catalog data still
  // loading): show the brand/product text (still useful on its own), but the
  // dropdown itself has nothing to switch to - don't offer to open it rather than
  // popping an empty floating panel.
  const canSwitch = products.length > 0;

  return (
    <Box ref={anchorRef} className="h-12 shrink-0 border-b border-line">
      <Button
        variant="ghost"
        aria-haspopup={canSwitch ? "menu" : undefined}
        aria-expanded={canSwitch ? open : undefined}
        onClick={canSwitch ? () => setOpen((value) => !value) : undefined}
        className="h-full w-full justify-between gap-2 rounded-none px-3 font-normal hover:bg-neutral-50"
      >
        {/* No aria-label override - the visible product name + brand text below is
            already a complete, correct accessible name (axe's
            label-content-name-mismatch rule: an aria-label must be a superset of the
            visible text, and "Product: X" wasn't - it dropped the brand text
            entirely, a real violation caught by the it-ticket e2e a11y scan). */}
        <Box as="span" className="flex min-w-0 items-center gap-2">
          {logoSrc ? (
            // A generic shared atom, not tied to any one app's next/image loader
            // config - plain <img> is correct here, same as avatar.tsx.
            <img
              src={logoSrc}
              alt=""
              width={22}
              height={22}
              className="h-[22px] w-[22px] shrink-0 object-contain"
            />
          ) : null}
          <Box as="span" className="flex min-w-0 flex-col text-left">
            <Typography as="span" size="xs" tone="muted" className="leading-none">
              {product?.name}
            </Typography>
            <Typography as="span" size="sm" weight="semibold" truncate className="leading-tight">
              {brand}
            </Typography>
          </Box>
        </Box>
        {canSwitch ? (
          <ChevronsUpDown size={14} aria-hidden className="shrink-0 text-neutral-500" />
        ) : null}
      </Button>
      <Menu
        open={canSwitch && open}
        onClose={() => setOpen(false)}
        anchorRef={anchorRef}
        placement="bottom-start"
        ariaLabel={menuLabel}
        minWidth={224}
      >
        {products.map((item) => (
          <MenuItem
            key={item.id}
            onSelect={() => onChange(item.id)}
            icon={
              item.id === currentId ? (
                <Check size={14} />
              ) : (
                <Box as="span" className="inline-block size-3.5" />
              )
            }
          >
            {item.name}
          </MenuItem>
        ))}
      </Menu>
    </Box>
  );
}
