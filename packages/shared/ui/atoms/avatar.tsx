"use client";

import { useState } from "react";
import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// Ported from the Archetype Group Design System mockup (/home/luong/new-intranet-mockup,
// 2026-12-01).

export type AvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
export type AvatarShape = "circle" | "square";

export type AvatarStatus = "online" | "offline" | "away" | "busy";

export interface AvatarOwnProps {
  size?: AvatarSize;
  shape?: AvatarShape;
  src?: string;
  alt?: string;
  /** Initials shown when there is no `src` (or it fails to load). */
  fallback?: string;
  status?: AvatarStatus;
  /** Accessible label for the status dot, given its value - omitted (no aria-label on
   * the dot) when `status` is set but this isn't provided, rather than hardcoding an
   * English fallback (.claude/rules/general.md #3: no hardcoded UI text). */
  statusLabel?: (status: AvatarStatus) => string;
}

export type AvatarProps<C extends React.ElementType = "div"> = PolymorphicComponentPropWithRef<
  C,
  AvatarOwnProps
>;

const avatarSizes: Record<AvatarSize, string> = {
  xs: "h-6 w-6 text-xs",
  sm: "h-8 w-8 text-sm",
  md: "h-10 w-10 text-base",
  lg: "h-12 w-12 text-lg",
  xl: "h-16 w-16 text-xl",
  "2xl": "h-20 w-20 text-2xl",
};

const avatarShapes: Record<AvatarShape, string> = {
  circle: "rounded-full",
  square: "rounded-md",
};

const statusColors: Record<NonNullable<AvatarOwnProps["status"]>, string> = {
  online: "bg-success",
  offline: "bg-neutral-400",
  away: "bg-warning",
  busy: "bg-error",
};

const statusSizes: Record<AvatarSize, string> = {
  xs: "h-1.5 w-1.5",
  sm: "h-2 w-2",
  md: "h-2.5 w-2.5",
  lg: "h-3 w-3",
  xl: "h-4 w-4",
  "2xl": "h-5 w-5",
};

export const Avatar = forwardPolymorphicRef<"div", AvatarOwnProps>(
  <C extends React.ElementType = "div">(
    {
      as,
      size = "md",
      shape = "circle",
      src,
      alt,
      fallback,
      status,
      statusLabel,
      className,
      ...props
    }: AvatarProps<C>,
    ref: PolymorphicRef<C>,
  ) => {
    const Component: React.ElementType = as ?? "div";
    const [imageError, setImageError] = useState(false);
    const showImage = src && !imageError;

    return (
      <Component ref={ref} className={cn("relative inline-flex", className)} {...props}>
        <div
          className={cn(
            "flex items-center justify-center overflow-hidden bg-neutral-200 font-medium text-neutral-700",
            avatarSizes[size],
            avatarShapes[shape],
          )}
        >
          {showImage ? (
            // A generic shared atom, not tied to any one app's next/image loader
            // config - plain <img> is correct here, not a lint gap.
            <img
              src={src}
              alt={alt ?? ""}
              className="h-full w-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : fallback ? (
            // `alt` explicitly `""` (the standard <img alt=""> "decorative, hide from
            // AT" convention) is a real, distinct signal from "no alt was passed at
            // all" - `alt || fallback` used to conflate the two (an explicit `alt=""`
            // still got overridden with the fallback initial as the name). Checking
            // `undefined` specifically respects that distinction; `alt` plain `""`
            // deliberately renders no aria-label on this span (the caller asked for
            // decorative), same as it would on a real `<img>`.
            <span aria-label={alt === undefined ? fallback : alt || undefined}>{fallback}</span>
          ) : (
            <svg
              className="h-full w-full text-neutral-400"
              fill="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          )}
        </div>

        {status ? (
          <span
            role="img"
            className={cn(
              "absolute bottom-0 right-0 rounded-full border-2 border-white",
              statusColors[status],
              statusSizes[size],
            )}
            aria-label={statusLabel?.(status)}
          />
        ) : null}
      </Component>
    );
  },
);

Avatar.displayName = "Avatar";
