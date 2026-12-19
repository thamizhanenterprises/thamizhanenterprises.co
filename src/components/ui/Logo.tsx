import Link from "next/link";

/** Mark: a signal "T" built from two rails and a sleeper, inside a rounded badge. */
export function LogoMark({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect x="1" y="1" width="30" height="30" rx="9" fill="#0a1120" stroke="#22d3ee" strokeOpacity=".5" />
      <path d="M8 10h16" stroke="#22d3ee" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M14 10v14M18 10v14" stroke="#e6ecf7" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12.5 15h7M12.5 20h7" stroke="#e6ecf7" strokeOpacity=".45" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="24" cy="10" r="2.2" fill="#22d3ee" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group flex items-center gap-2.5" aria-label="Thamizhan Enterprises home">
      <LogoMark />
      <span className="font-display text-[15px] font-semibold tracking-wide text-ink-100">
        THAMIZHAN<span className="text-signal">.</span>
      </span>
    </Link>
  );
}
