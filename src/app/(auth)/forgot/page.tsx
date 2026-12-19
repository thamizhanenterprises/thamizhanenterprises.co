import type { Metadata } from "next";
import { ForgotForm } from "@/components/portal/AuthForms";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPage() {
  return (
    <>
      <h1 className="font-display text-2xl font-bold">Reset your password</h1>
      <p className="mt-2 mb-8 text-sm text-ink-400">We&apos;ll email you a link to set a new one.</p>
      <ForgotForm />
    </>
  );
}
