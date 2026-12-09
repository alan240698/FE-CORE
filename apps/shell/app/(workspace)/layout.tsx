import { ShellWorkspace } from "./shell-workspace";

// `(workspace)` (no URL segment): every signed-in page, inside the workspace chrome. The
// sign-in pages live in the sibling `(auth)` group, without it.
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <ShellWorkspace>{children}</ShellWorkspace>;
}
