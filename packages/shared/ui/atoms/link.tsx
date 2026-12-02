import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

export const LINK_VARIANTS = ["default", "primary", "muted", "underline"] as const;

export const LINK_SIZES = ["sm", "md", "lg"] as const;

// -----------------------------------------------------------------------------
// Types
// -----------------------------------------------------------------------------

export type LinkVariant = (typeof LINK_VARIANTS)[number];
export type LinkSize = (typeof LINK_SIZES)[number];

export interface LinkOwnProps {
  variant?: LinkVariant;
  size?: LinkSize;
  /** Opens an anchor in a new tab with a trailing external-link icon. */
  external?: boolean;
  disabled?: boolean;
}

export type LinkProps<C extends React.ElementType = "a"> = PolymorphicComponentPropWithRef<
  C,
  LinkOwnProps
>;

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const linkVariants = {
  default: "text-primary hover:text-primary-hover active:text-primary-active",
  primary: "text-primary hover:text-primary-hover active:text-primary-active font-medium",
  muted: "text-neutral-600 hover:text-neutral-900 active:text-neutral-900",
  underline:
    "text-neutral-900 underline decoration-2 underline-offset-2 hover:text-primary hover:decoration-primary",
} satisfies Record<LinkVariant, string>;

const linkSizes = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
} satisfies Record<LinkSize, string>;

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

export const Link = forwardPolymorphicRef<"a", LinkOwnProps>(
  <C extends React.ElementType = "a">(
    {
      as,
      variant = "default",
      size = "md",
      external = false,
      disabled = false,
      className,
      children,
      href,
      ...props
    }: LinkProps<C> & { href?: string },
    ref: PolymorphicRef<C>,
  ) => {
    const Component: React.ElementType = as ?? "a";
    const isButton = Component === "button";
    const isAnchor = Component === "a";
    const isExternalLink = external && isAnchor && !disabled;

    return (
      <Component
        {...props}
        ref={ref}
        href={disabled ? undefined : href}
        aria-disabled={disabled || undefined}
        className={cn(
          "inline-flex items-center gap-xs",
          "transition-colors duration-200",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
          "rounded-sm",
          linkVariants[variant],
          linkSizes[size],
          disabled && "pointer-events-none cursor-not-allowed opacity-50",
          className,
        )}
        {...(isExternalLink ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        {...(isButton ? { type: "button", disabled } : {})}
      >
        {children}

        {isExternalLink && (
          <svg
            className="h-3 w-3 shrink-0"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        )}
      </Component>
    );
  },
);

Link.displayName = "Link";
