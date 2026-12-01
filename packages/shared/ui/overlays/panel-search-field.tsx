import { Search } from "lucide-react";
import type { InputHTMLAttributes, Ref } from "react";
import { cn } from "../utils/cn";
import { Typography } from "../atoms/typography";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01). No "use client" -
// purely presentational (value/onChange/ref are all caller-supplied, no state of its
// own) - see .claude/rules/components-and-hooks.md #1. First real consumers:
// CommandPalette and NewTabDialog's search fields.

interface PanelSearchFieldProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "size" | "type" | "className"
> {
  /** Names the field for assistive technology; the placeholder is not a name. */
  "aria-label": string;
  /** Keys shown at the right as a hint, for example `['Ctrl', 'K']`. */
  shortcut?: readonly string[];
  ref?: Ref<HTMLInputElement>;
  className?: string;
}

/**
 * The search row at the top of a dropdown panel: a magnifier and a bare input, no
 * border and no shadow, with a light line under it, so it reads as part of the panel
 * and not as a field placed on it.
 */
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
      <Search size={14} aria-hidden className="shrink-0 text-neutral-400" />
      <input
        ref={ref}
        type="text"
        className="min-w-0 flex-1 bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
        {...inputProps}
      />
      {shortcut?.length ? (
        <span className="flex shrink-0 items-center gap-1">
          {shortcut.map((key) => (
            <Typography
              as="kbd"
              key={key}
              size="xs"
              tone="muted"
              className="rounded border border-neutral-200 px-1.5 py-0.5"
            >
              {key}
            </Typography>
          ))}
        </span>
      ) : null}
    </div>
  );
}
