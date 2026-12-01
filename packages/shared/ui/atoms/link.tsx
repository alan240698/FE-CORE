import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// Ported from /home/luong/streamlined-intranet-layout (2026-12-01) - a plain styled
// anchor (Next.js-free: this package never imports next/link - see
// .claude/rules/architecture.md #4). `external` here means "opens in a new browser
// tab" (a real off-site link) - unrelated to AppSidebarNavItem's own `external` flag,
// which means "a different Multi-Zones app" and is handled one level up by the app
// wiring, not by this atom.

export type LinkVariant = "default" | "primary" | "muted" | "underline";
export type LinkSize = "sm" | "md" | "lg";

export interface LinkOwnProps {
  variant?: LinkVariant;
  size?: LinkSize;
  /** Opens in a new tab (`target="_blank"`, `rel="noopener noreferrer"`) with a trailing icon. */
  external?: boolean;
  disabled?: boolean;
}

export type LinkProps<C extends React.ElementType = "a"> = PolymorphicComponentPropWithRef<
  C,
  LinkOwnProps
>;

const linkVariants: Record<LinkVariant, string> = {
  default: "text-primary hover:text-primary-hover active:text-primary-active",
  primary: "text-primary hover:text-primary-hover active:text-primary-active font-medium",
  muted: "text-neutral-600 hover:text-neutral-900 active:text-neutral-900",
  underline:
    "text-neutral-900 underline decoration-2 underline-offset-2 hover:text-primary hover:decoration-primary",
};

const linkSizes: Record<LinkSize, string> = {
  sm: "text-sm",
  md: "text-base",
  lg: "text-lg",
};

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
    // A link styled as a button must not submit the form it sits in.
    const buttonProps = Component === "button" ? { type: "button" as const, disabled } : {};
    const externalProps = external ? { target: "_blank", rel: "noopener noreferrer" } : {};

    return (
      <Component
        ref={ref}
        href={disabled ? undefined : href}
        aria-disabled={disabled}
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
        {...externalProps}
        {...buttonProps}
        {...props}
      >
        {children}
        {external && !disabled ? (
          <svg
            className="h-3 w-3"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
            />
          </svg>
        ) : null}
      </Component>
    );
  },
);

Link.displayName = "Link";
