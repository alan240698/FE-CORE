// Shared surface class names - the actual CSS lives in
// packages/tailwind-config/theme.css, next to `.ui-btn-outline`. Use these constants
// instead of repeating the class name so the handful of real consumers (Menu,
// CommandPaletteTrigger) stay in sync if the class is ever renamed.
export const uiControl = "ui-control";
/** Adds the light shadow to a `uiControl`. */
export const uiControlShadow = "ui-control-shadow";
export const uiDropdownPanel = "ui-dropdown-panel";
