"use client";

import { useState } from "react";
import type React from "react";
import { cn } from "../utils/cn";
import { forwardPolymorphicRef } from "../utils/polymorphic";
import type { PolymorphicComponentPropWithRef, PolymorphicRef } from "../utils/polymorphic";

// -----------------------------------------------------------------------------
// Constants & Types
// -----------------------------------------------------------------------------

export const AVATAR_SIZES = ["xs", "sm", "md", "lg", "xl", "2xl"] as const;

export const AVATAR_SHAPES = ["circle", "square"] as const;

export const AVATAR_STATUSES = ["online", "offline", "away", "busy"] as const;

export type AvatarSize = (typeof AVATAR_SIZES)[number];
export type AvatarShape = (typeof AVATAR_SHAPES)[number];
export type AvatarStatus = (typeof AVATAR_STATUSES)[number];

// -----------------------------------------------------------------------------
// Props
// -----------------------------------------------------------------------------

export interface AvatarOwnProps {
  size?: AvatarSize;
  shape?: AvatarShape;
  src?: string;
  alt?: string;
  /** Initials shown when there is no `src` or the image fails to load. */
  fallback?: string;
  status?: AvatarStatus;
  /**
   * Accessible label for the status indicator.
   * No label is rendered when this callback is omitted.
   */
  statusLabel?: (status: AvatarStatus) => string;
}

export type AvatarProps<C extends React.ElementType = "div"> = PolymorphicComponentPropWithRef<
  C,
  AvatarOwnProps
>;

// -----------------------------------------------------------------------------
// Styles
// -----------------------------------------------------------------------------

const avatarSizes = {
  xs: "h-6 w-6 text-xs",
  sm: "h-8 w-8 text-sm",
  md: "h-10 w-10 text-base",
  lg: "h-12 w-12 text-lg",
  xl: "h-16 w-16 text-xl",
  "2xl": "h-20 w-20 text-2xl",
} satisfies Record<AvatarSize, string>;

const avatarShapes = {
  circle: "rounded-full",
  square: "rounded-md",
} satisfies Record<AvatarShape, string>;

const statusColors = {
  online: "bg-success",
  offline: "bg-neutral-400",
  away: "bg-warning",
  busy: "bg-error",
} satisfies Record<AvatarStatus, string>;

const statusSizes = {
  xs: "h-1.5 w-1.5",
  sm: "h-2 w-2",
  md: "h-2.5 w-2.5",
  lg: "h-3 w-3",
  xl: "h-4 w-4",
  "2xl": "h-5 w-5",
} satisfies Record<AvatarSize, string>;

// -----------------------------------------------------------------------------
// Internal Components
// -----------------------------------------------------------------------------

interface AvatarImageProps {
  src: string;
  alt?: string;
  onError: (src: string) => void;
}

function AvatarImage({ src, alt, onError }: AvatarImageProps) {
  return (
    <img
      src={src}
      alt={alt ?? ""}
      className="h-full w-full object-cover"
      onError={() => onError(src)}
    />
  );
}

interface AvatarFallbackProps {
  fallback?: string;
  alt?: string;
}

function AvatarFallback({ fallback, alt }: AvatarFallbackProps) {
  if (fallback) {
    return (
      <span role="img" aria-label={alt === undefined ? fallback : alt || undefined}>
        {fallback}
      </span>
    );
  }

  return (
    <svg
      className="h-full w-full text-neutral-400"
      fill="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d="M24 20.993V24H0v-2.996A14.977 14.977 0 0112.004 15c4.904 0 9.26 2.354 11.996 5.993zM16.002 8.999a4 4 0 11-8 0 4 4 0 018 0z" />
    </svg>
  );
}

interface AvatarStatusIndicatorProps {
  status?: AvatarStatus;
  size: AvatarSize;
  statusLabel?: (status: AvatarStatus) => string;
}

function AvatarStatusIndicator({ status, size, statusLabel }: AvatarStatusIndicatorProps) {
  if (!status) return null;

  const label = statusLabel?.(status);

  return (
    <span
      {...(label
        ? { role: "img" as const, "aria-label": label }
        : { "aria-hidden": true as const })}
      className={cn(
        "absolute bottom-0 right-0 rounded-full border-2 border-white",
        statusColors[status],
        statusSizes[size],
      )}
    />
  );
}

// -----------------------------------------------------------------------------
// Avatar Content Mapping
// -----------------------------------------------------------------------------

interface AvatarContentProps {
  imageSrc?: string;
  alt?: string;
  fallback?: string;
  onImageError: (src: string) => void;
}

type AvatarContentType = "image" | "fallback";

const avatarContent = {
  image: ({ imageSrc, alt, onImageError }: AvatarContentProps) => (
    <AvatarImage src={imageSrc!} alt={alt} onError={onImageError} />
  ),

  fallback: ({ fallback, alt }: AvatarContentProps) => (
    <AvatarFallback fallback={fallback} alt={alt} />
  ),
} satisfies Record<AvatarContentType, (props: AvatarContentProps) => React.ReactNode>;

// -----------------------------------------------------------------------------
// Component
// -----------------------------------------------------------------------------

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

    const [failedSrc, setFailedSrc] = useState<string | undefined>();

    // Remember the failed URL so a different src can still load.
    const imageSrc = src && failedSrc !== src ? src : undefined;

    const contentType: AvatarContentType = imageSrc ? "image" : "fallback";

    const Content = avatarContent[contentType];

    return (
      <Component ref={ref} className={cn("relative inline-flex", className)} {...props}>
        <div
          className={cn(
            "flex items-center justify-center overflow-hidden bg-neutral-200 font-medium text-neutral-700",
            avatarSizes[size],
            avatarShapes[shape],
          )}
        >
          <Content imageSrc={imageSrc} alt={alt} fallback={fallback} onImageError={setFailedSrc} />
        </div>

        <AvatarStatusIndicator status={status} size={size} statusLabel={statusLabel} />
      </Component>
    );
  },
);

Avatar.displayName = "Avatar";
