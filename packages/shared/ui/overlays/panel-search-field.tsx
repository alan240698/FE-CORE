import { Search } from "lucide-react";
import type { InputHTMLAttributes, Ref } from "react";
import { Typography } from "../atoms/typography";
import { cn } from "../utils/cn";
import { uiSubtleIcon } from "../utils/ui-surface";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

const SEARCH_ICON_SIZE = 14;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export interface PanelSearchFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size" | "type" | "className"
> {
  /** Accessible name for the search input. */
  "aria-label": string;

  /** Keyboard shortcut hints, for example ["Ctrl", "K"]. */
  shortcut?: readonly string[];

  ref?: Ref<HTMLInputElement>;
  className?: string;
}

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

/** Search input for the top of a dropdown panel; fully controlled by the caller. */
export function PanelSearchField({
  shortcut,
  ref,
  className,
  ...inputProps
}: PanelSearchFieldProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center gap-2 border-b border-neutral-100 px-3 py-2",
        className,
      )}
    >
      <Search size={SEARCH_ICON_SIZE} aria-hidden="true" className={uiSubtleIcon} />

      <input
        // A filter, not a form field: no browser autofill/spellcheck popups over the results.
        autoComplete="off"
        spellCheck={false}
        {...inputProps}
        ref={ref}
        type="text"
        className="min-w-0 flex-1 bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
      />

      {shortcut && shortcut.length > 0 && (
        <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
          {shortcut.map((key, index) => (
            <Typography
              as="kbd"
              key={`${key}-${index}`}
              size="xs"
              tone="muted"
              className="rounded border border-neutral-200 px-1.5 py-0.5"
            >
              {key}
            </Typography>
          ))}
        </span>
      )}
    </div>
  );
}
