"use client";

import { useRouter } from "next/navigation";
import { useWorkspaceSession } from "@archetype/core";
import { WorkspaceChrome } from "@archetype/shared";

/** The shell's side of the shared workspace chrome. One page today ("home"); derive the
 * id from `usePathname()` once there are more. */
export function ShellWorkspace({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const session = useWorkspaceSession();

  return (
    <WorkspaceChrome zone="shell" currentPageId="home" router={router} {...session}>
      {children}
    </WorkspaceChrome>
  );
}
