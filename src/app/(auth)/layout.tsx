import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { StarField } from "@/components/site/StarField";
import { RailMap } from "@/components/site/RailMap";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative flex flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-white">
              <ArrowLeft className="size-4" /> Back to site
            </Link>
            <ThemeToggle />
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">{children}</div>
        <p className="text-center text-xs text-ink-400">Thamizhan Enterprises · Team portal</p>
      </div>

      <aside className="relative hidden overflow-hidden border-l border-white/[0.06] bg-ink-900 lg:flex lg:flex-col lg:justify-center">
        <StarField />
        <div className="absolute inset-0 bg-[radial-gradient(50%_50%_at_50%_40%,color-mix(in_oklab,var(--series-1)_13%,transparent),transparent_70%)]" />
        <div className="relative mx-auto w-full max-w-lg px-10">
          <p className="text-xs font-semibold tracking-[0.25em] text-ink-400 uppercase">Control system</p>
          <h2 className="mt-3 font-display text-3xl font-bold leading-tight">
            Every train. Every stop.
            <br />
            <span className="text-signal">Every minute late.</span>
          </h2>
          <div className="mt-8">
            <RailMap />
          </div>
        </div>
      </aside>
    </div>
  );
}
