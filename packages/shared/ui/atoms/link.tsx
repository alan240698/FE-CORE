import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";
import { uiFocusRing, uiTransitionColors } from "../utils/ui-surface";

// -----------------------------------------------------------------------------
// Constants
// -----------------------------------------------------------------------------

export const LINK_VARIANTS = ["default", "primary", "muted", "underline"] as const;

export const LINK_SIZES = ["sm", "md", "lg"] as const;

// Schemes that run script when followed (browsers already block top-level `data:`).
const UNSAFE_SCHEMES = new Set(["javascript", "vbscript"]);

// Only resolves relative hrefs; never fetched.
const URL_PARSE_BASE = "https://base.invalid";

const NEW_TAB_REL = ["noopener", "noreferrer"];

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
// Helpers
// -----------------------------------------------------------------------------

/**
 * Drops an href with a script-running scheme. Parsed by the URL parser, as the browser
 * does, so `java\tscript:` or a leading space can't slip past a plain prefix check.
 */
function getSafeHref(href: string | undefined): string | undefined {
  if (href === undefined || !URL.canParse(href, URL_PARSE_BASE)) return undefined;
  // `protocol` ends with ":".
  const scheme = new URL(href, URL_PARSE_BASE).protocol.slice(0, -1);
  return UNSAFE_SCHEMES.has(scheme) ? undefined : href;
}

/** A new tab must not get `window.opener` or the referrer, whatever `rel` the caller set. */
function getNewTabRel(rel: string | undefined): string {
  const tokens = new Set(rel?.split(/\s+/).filter(Boolean));
  for (const token of NEW_TAB_REL) tokens.add(token);
  return [...tokens].join(" ");
}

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
      target,
      rel,
      ...props
    }: LinkProps<C> & { href?: string; target?: string; rel?: string },
    ref: PolymorphicRef<C>,
  ) => {
    const Component: React.ElementType = as ?? "a";
    const isButton = Component === "button";
    const isAnchor = Component === "a";
    const isExternalLink = external && isAnchor && !disabled;
    const linkTarget = isExternalLink ? "_blank" : target;

    return (
      <Component
        {...props}
        ref={ref}
        href={disabled ? undefined : getSafeHref(href)}
        target={linkTarget}
        rel={linkTarget === "_blank" ? getNewTabRel(rel) : rel}
        aria-disabled={disabled || undefined}
        className={cn(
          "inline-flex items-center gap-xs",
          uiTransitionColors,
          uiFocusRing,
          "rounded-sm",
          linkVariants[variant],
          linkSizes[size],
          disabled && "pointer-events-none cursor-not-allowed opacity-50",
          className,
        )}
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
