"use client";

import { Settings } from "lucide-react";

export interface SidebarSettingsButtonProps {
  label: string;
  onClick: () => void;
}

/**
 * The one interactive element inside an otherwise-static sidebar footer - its own
 * tiny Client Component so AppSidebar itself can stay a Server Component (see
 * .claude/rules/components-and-hooks.md #1: push `"use client"` as far down the tree
 * as possible, never mark a whole shell/layout component client-side to reach one
 * stateful leaf).
 */
export function SidebarSettingsButton({ label, onClick }: SidebarSettingsButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="motion-colors flex h-7 w-7 items-center justify-center rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600"
    >
      <Settings size={16} />
    </button>
  );
}
