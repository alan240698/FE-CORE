import type React from "react";
import { cn } from "../../utils/cn";

// Page title row: a heading plus one action slot.
export interface PageHeaderProps {
  title: string;
  action?: React.ReactNode;
  className?: string;
}

export function PageHeader({ title, action, className }: PageHeaderProps) {
  return (
    // Stacks on mobile; one row from `sm:` up, or both parts get squeezed on narrow screens.
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <h1 className="font-display text-neutral-900 text-3xl font-semibold">{title}</h1>
      {action}
    </div>
  );
}
