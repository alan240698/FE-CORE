/** Shared surface class tokens (CSS in packages/tailwind-config/theme.css). Reuse instead of repeating classes. */

/** Base surface style for interactive controls. */
export const uiControl = "ui-control";

/** Adds a light shadow to a uiControl. */
export const uiControlShadow = "ui-control-shadow";

/** Shared dropdown panel surface style. */
export const uiDropdownPanel = "ui-dropdown-panel";

/**
 * Large floating overlay panel (dialog, sheet, popover card): border colour, background,
 * shadow. Excludes border width/side (the mobile sheet wants only `border-t`); callers
 * add that, radius, sizing, layout and animation.
 */
export const uiOverlayPanel = "border-neutral-200 bg-surface-card shadow-xl";

/**
 * Focus-visible ring for keyboard-focused interactive elements. `outline-hidden`, not
 * `outline-none`: forced-colors mode drops the ring (a box-shadow) but keeps the outline.
 */
export const uiFocusRing =
  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2";

/** Colour transition for hover/active/focus colour changes (not layout or opacity). */
export const uiTransitionColors = "transition-colors duration-200";

/** Sizing for a thin vertical divider. No colour: callers differ (fixed vs conditional). */
export const uiDividerLine = "h-4 w-px";

/** Tone for a small muted icon (scroll button, "+"/menu trigger, switcher chevron). */
export const uiMutedIcon = "shrink-0 text-neutral-500";

/** Tone for a subtle non-interactive icon (separator, chevron); lighter than `uiMutedIcon`. */
export const uiSubtleIcon = "shrink-0 text-neutral-400";

/**
 * Dimmed scrim with fade-in behind a drawer/sheet/popover. Excludes position
 * (`fixed`/`absolute`) and z-index. NewTabDialog's mobile sheet uses a darker scrim on purpose.
 */
export const uiScrimBackdrop = "motion-drawer-backdrop inset-0 bg-neutral-900/20";
