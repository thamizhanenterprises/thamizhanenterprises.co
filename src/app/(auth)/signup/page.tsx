import type { Metadata } from "next";
import { SignupForm } from "@/components/portal/AuthForms";

export const metadata: Metadata = { title: "Create account" };

export default function SignupPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Join the team</h1>
      <p className="mt-2 mb-8 text-sm text-ink-400">
        Create your account. An admin approves new members before they can see team data.
      </p>
      <SignupForm />
    </>
  );
}
