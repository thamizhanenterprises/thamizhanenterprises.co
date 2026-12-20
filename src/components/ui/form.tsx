import { Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

export const inputClass =
  "w-full rounded-xl border border-white/10 bg-ink-900/70 px-4 py-3 text-sm text-ink-100 placeholder:text-ink-400 transition focus:border-signal/60 focus:bg-ink-900 focus:outline-none disabled:opacity-60";

export function Field({ label, hint, children }: { label: string; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="flex items-center justify-between text-xs font-medium text-ink-300">
        {label}
        {hint}
      </span>
      {children}
    </label>
  );
}

export function SubmitButton({
  pending,
  children,
  className = "",
  ...rest
}: { pending?: boolean } & ComponentProps<"button">) {
  return (
    <button
      {...rest}
      disabled={pending || rest.disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-signal px-5 py-3 text-sm font-semibold text-ink-950 transition hover:bg-signal-soft disabled:opacity-60 ${className}`}
    >
      {pending && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function Notice({ tone, children }: { tone: "error" | "success" | "info"; children: ReactNode }) {
  const styles = {
    error: "border-danger/30 bg-danger/10 text-danger",
    success: "border-go/30 bg-go/10 text-go",
    info: "border-series-1/30 bg-series-1/10 text-series-1",
  }[tone];
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${styles}`}>
      {children}
    </p>
  );
}
