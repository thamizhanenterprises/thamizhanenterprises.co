import Image from "next/image";
import Link from "next/link";

// Traced from the official Thamizhan Enterprises logo (white on transparent).
// Files live in /public/brand: *-logo.svg (horizontal lockup) and *-mark.svg (symbol), plus black versions.

/** The "T" symbol on its own. */
export function LogoMark({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <Image
      src="/brand/thamizhan-mark.svg"
      alt=""
      width={2190}
      height={1578}
      unoptimized
      className={className}
      aria-hidden
    />
  );
}

/** Full horizontal logo: symbol + THAMIZHAN ENTERPRISES. */
export function Logo({ href = "/", className = "h-8 w-auto sm:h-9" }: { href?: string; className?: string }) {
  return (
    <Link href={href} className="flex items-center" aria-label="Thamizhan Enterprises home">
      <Image
        src="/brand/thamizhan-logo.svg"
        alt="Thamizhan Enterprises"
        width={5916}
        height={975}
        unoptimized
        priority
        className={className}
      />
    </Link>
  );
}
