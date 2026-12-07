import { getServerMessages } from "../messages/server";
import { WorkspaceChrome } from "./workspace-chrome";

// The `(workspace)` route group (a folder in parentheses adds NO segment to the URL -
// `(workspace)/page.tsx` is still `/`): every signed-in page of the shell, wrapped in
// the workspace chrome. The sign-in pages live in the sibling `(auth)` group instead.
export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const messages = await getServerMessages();

  return <WorkspaceChrome messages={messages}>{children}</WorkspaceChrome>;
}
