import { AuthLayout } from "./components/AuthLayout";

// The `(auth)` route group (no URL segment): the sign-in pages, rendered in their own
// centered frame instead of the workspace chrome - there is no session to show a
// sidebar/tabs for yet. Sibling of `(workspace)`; both sit under the root layout, so the
// store and `<SessionBootstrap/>` (`../providers.tsx`) are available here too.
export default function AuthRouteLayout({ children }: { children: React.ReactNode }) {
  return <AuthLayout>{children}</AuthLayout>;
}
