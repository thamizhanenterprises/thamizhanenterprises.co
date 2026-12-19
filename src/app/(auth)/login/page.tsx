import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/portal/AuthForms";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Welcome back</h1>
      <p className="mt-2 mb-8 text-sm text-ink-400">Sign in to the Thamizhan control system.</p>
      <Suspense>
        <LoginForm />
      </Suspense>
    </>
  );
}
