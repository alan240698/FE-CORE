"use client";

import { Check, ChevronsUpDown } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Box } from "../../atoms/box";
import { Button } from "../../atoms/button";
import { Typography } from "../../atoms/typography";
import { Menu, MenuItem } from "../../overlays/menu";
import { uiMutedIcon } from "../../utils/ui-surface";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const PRODUCT_SWITCHER_STYLES = {
  container: "h-12 shrink-0 border-b border-line",
  button: "h-full w-full justify-between gap-2 rounded-none px-3 font-normal hover:bg-neutral-50",
  content: "flex min-w-0 items-center gap-2",
  logo: "h-[22px] w-[22px] shrink-0 object-contain",
  text: "flex min-w-0 flex-col text-left",
  productName: "leading-none",
  brand: "leading-tight",
  switchIcon: uiMutedIcon,
  emptyIcon: "inline-block size-3.5",
} as const;

const PRODUCT_LOGO_SIZE = 22;
const SWITCH_ICON_SIZE = 14;
const MENU_MIN_WIDTH = 224;

const MENU_PLACEMENT = "bottom-start" as const;

// APG menu button: the arrow keys open the menu too (Enter/Space are the native click).
const OPEN_MENU_KEYS = new Set(["ArrowDown", "ArrowUp"]);

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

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

interface ProductIdentityProps {
  brand: string;
  productName?: string;
  logoSrc?: string;
}

interface ProductMenuItemsProps {
  products: ProductOption[];
  currentId: string;
  onChange: (id: string) => void;
}

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------

function getCurrentProduct(products: ProductOption[], currentId: string) {
  return products.find((item) => item.id === currentId) ?? products[0];
}

function renderProductLogo(logoSrc?: string) {
  if (!logoSrc) return null;

  return (
    <img
      src={logoSrc}
      alt=""
      width={PRODUCT_LOGO_SIZE}
      height={PRODUCT_LOGO_SIZE}
      className={PRODUCT_SWITCHER_STYLES.logo}
    />
  );
}

function renderSwitchIcon(canSwitch: boolean) {
  if (!canSwitch) return null;

  return (
    <ChevronsUpDown
      size={SWITCH_ICON_SIZE}
      aria-hidden
      className={PRODUCT_SWITCHER_STYLES.switchIcon}
    />
  );
}

function renderProductIcon(isCurrent: boolean) {
  if (isCurrent) {
    return <Check size={SWITCH_ICON_SIZE} />;
  }

  return <Box as="span" className={PRODUCT_SWITCHER_STYLES.emptyIcon} />;
}

// -----------------------------------------------------------------------------
// Sub-components
// -----------------------------------------------------------------------------

function ProductIdentity({ brand, productName, logoSrc }: ProductIdentityProps) {
  return (
    <Box as="span" className={PRODUCT_SWITCHER_STYLES.content}>
      {renderProductLogo(logoSrc)}

      <Box as="span" className={PRODUCT_SWITCHER_STYLES.text}>
        {productName ? (
          <Typography
            as="span"
            size="xs"
            tone="muted"
            truncate
            title={productName}
            className={PRODUCT_SWITCHER_STYLES.productName}
          >
            {productName}
          </Typography>
        ) : null}

        <Typography
          as="span"
          size="sm"
          weight="semibold"
          truncate
          title={brand}
          className={PRODUCT_SWITCHER_STYLES.brand}
        >
          {brand}
        </Typography>
      </Box>
    </Box>
  );
}

function ProductMenuItems({ products, currentId, onChange }: ProductMenuItemsProps) {
  return (
    <>
      {products.map((item) => (
        <MenuItem
          key={item.id}
          onSelect={() => onChange(item.id)}
          checked={item.id === currentId}
          icon={renderProductIcon(item.id === currentId)}
        >
          {item.name}
        </MenuItem>
      ))}
    </>
  );
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/**
 * Sidebar header displaying the current product and
 * a dropdown for switching between available products.
 */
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
  const menuId = useId();

  const product = getCurrentProduct(products, currentId);
  const canSwitch = products.length > 0;

  const handleToggle = () => {
    if (!canSwitch) return;
    setOpen((previous) => !previous);
  };

  const handleClose = () => {
    setOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!canSwitch || !OPEN_MENU_KEYS.has(event.key)) return;
    event.preventDefault();
    setOpen(true);
  };

  return (
    <Box ref={anchorRef} className={PRODUCT_SWITCHER_STYLES.container}>
      <Button
        variant="ghost"
        aria-haspopup={canSwitch ? "menu" : undefined}
        aria-expanded={canSwitch ? open : undefined}
        aria-controls={canSwitch && open ? menuId : undefined}
        onClick={canSwitch ? handleToggle : undefined}
        onKeyDown={handleKeyDown}
        className={PRODUCT_SWITCHER_STYLES.button}
      >
        <ProductIdentity brand={brand} productName={product?.name} logoSrc={logoSrc} />

        {renderSwitchIcon(canSwitch)}
      </Button>

      <Menu
        id={menuId}
        open={canSwitch && open}
        onClose={handleClose}
        anchorRef={anchorRef}
        placement={MENU_PLACEMENT}
        ariaLabel={menuLabel}
        minWidth={MENU_MIN_WIDTH}
      >
        <ProductMenuItems products={products} currentId={currentId} onChange={onChange} />
      </Menu>
    </Box>
  );
}
