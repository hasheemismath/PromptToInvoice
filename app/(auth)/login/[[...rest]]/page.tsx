import type { Metadata } from "next";
import { SignIn } from "@clerk/nextjs";

export const metadata: Metadata = { title: "Sign in" };

// Clerk renders the sign-in flow (email/password, social logins, MFA).
// A `redirect_url` query param (added by the /app route protection) is honored automatically.
export default function LoginPage() {
  return <SignIn path="/login" signUpUrl="/signup" fallbackRedirectUrl="/app/dashboard" />;
}
