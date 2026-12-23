import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

// Access is enforced by proxy.ts (Clerk redirects signed-out users to /login).
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
