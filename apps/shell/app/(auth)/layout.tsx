import { AuthLayout } from "./components/AuthLayout";

// Sign-in pages get a centered frame, not the workspace chrome (no session yet).
// The root layout's store and <SessionBootstrap/> still apply.
export default function AuthRouteLayout({ children }: { children: React.ReactNode }) {
  return <AuthLayout>{children}</AuthLayout>;
}
