/**
 * Shared surface class tokens.
 *
 * The actual CSS definitions live in:
 * packages/tailwind-config/theme.css
 *
 * Use these constants instead of repeating class names
 * across components to keep shared styles consistent.
 */

/** Base surface style for interactive controls. */
export const uiControl = "ui-control";

/** Adds a light shadow to a uiControl. */
export const uiControlShadow = "ui-control-shadow";

/** Shared dropdown panel surface style. */
export const uiDropdownPanel = "ui-dropdown-panel";

/**
 * Shared surface for a large floating overlay panel (a modal dialog, a sheet, a
 * popover card) — a card's border colour, background and drop shadow. Distinct from
 * `uiDropdownPanel` (a different background/shadow recipe, scoped to Menu's small
 * anchored dropdown) — found duplicated verbatim across CommandPalette, NewTabDialog
 * (×3) and NotificationsMenu before this constant existed. Deliberately does NOT
 * include the border's own width/side (`border` vs `border-t`) - NewTabDialog's mobile
 * sheet is flush with 3 viewport edges and only wants a top border, so that stays each
 * caller's own class alongside this one, next to its corner radius, sizing, layout
 * (`flex flex-col`, `max-w-*`, ...) and entrance animation class.
 */
export const uiOverlayPanel = "border-neutral-200 bg-surface-card shadow-xl";

/**
 * Shared focus-visible ring for a keyboard-focused interactive element — found
 * duplicated verbatim in Button, Link and TabStrip's own `Tab` (outside atoms/
 * entirely) before this constant existed.
 */
export const uiFocusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

/**
 * Shared colour transition for an element whose text/background/border colour
 * changes on hover/active/focus (not layout or opacity) — found duplicated verbatim
 * in Button, Link and Typography before this constant existed.
 */
export const uiTransitionColors = "transition-colors duration-200";

/**
 * Shared sizing for a thin vertical rule divider — found duplicated in AppHeader's
 * action-row divider and TabStrip's own tab divider before this constant existed.
 * Deliberately does NOT include colour: AppHeader's divider is a fixed
 * `bg-neutral-200`, while TabStrip's is conditional (`bg-neutral-300` only when lit),
 * so colour stays each caller's own class alongside this one.
 */
export const uiDividerLine = "h-4 w-px";

/**
 * Shared tone for a small, muted, non-interactive-looking icon (a scroll button, a
 * "+"/menu trigger, a switcher chevron) — found duplicated verbatim across AppHeader
 * (×2), TabStrip's scroll buttons, ProductSwitcher, SidebarPinned's edit-row icon and
 * NewTabDialog before this constant existed.
 */
export const uiMutedIcon = "shrink-0 text-neutral-500";

/**
 * Shared tone for a small, subtle non-interactive icon (a breadcrumb separator, a
 * trailing disclosure chevron, a search field's own icon) — one shade lighter than
 * `uiMutedIcon` — found duplicated verbatim across PanelSearchField and NewTabDialog
 * (×2) before this constant existed.
 */
export const uiSubtleIcon = "shrink-0 text-neutral-400";

/**
 * Shared dimmed scrim behind a drawer/sheet/popover (`motion-drawer-backdrop`'s own
 * fade-in, positioned to cover the viewport, at the "standard" dimming level) — found
 * duplicated verbatim across AppFrame's mobile drawer, CommandPalette and NewTabDialog
 * (×2) before this constant existed. Deliberately does NOT include the position type
 * (`fixed` vs `absolute` - depends on the nearest positioned ancestor) or z-index, which
 * stay each caller's own class. NewTabDialog's full-screen mobile sheet intentionally
 * uses a darker `bg-neutral-900/30` instead of this token - a deeper, more "modal"
 * takeover than the smaller popovers this token covers, not an oversight.
 */
export const uiScrimBackdrop = "motion-drawer-backdrop inset-0 bg-neutral-900/20";
