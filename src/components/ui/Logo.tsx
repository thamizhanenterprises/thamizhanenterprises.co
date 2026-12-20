import Image from "next/image";
import Link from "next/link";

// Traced from the official Thamizhan Enterprises logo.
// /public/brand has white (dark mode) and -black (light mode) versions of each.
// Both are rendered and CSS shows the right one, so there's no flash on theme switch.

function ThemedImage({
  name,
  alt,
  width,
  height,
  className,
  priority,
}: {
  name: "thamizhan-logo" | "thamizhan-mark";
  alt: string;
  width: number;
  height: number;
  className: string;
  priority?: boolean;
}) {
  return (
    <>
      <Image
        src={`/brand/${name}-black.svg`}
        alt={alt}
        width={width}
        height={height}
        unoptimized
        priority={priority}
        className={`${className} dark:hidden`}
      />
      <Image
        src={`/brand/${name}.svg`}
        alt={alt}
        width={width}
        height={height}
        unoptimized
        priority={priority}
        className={`${className} hidden dark:block`}
      />
    </>
  );
}

/** The "T" symbol on its own. */
export function LogoMark({ className = "h-8 w-auto" }: { className?: string }) {
  return <ThemedImage name="thamizhan-mark" alt="" width={2190} height={1578} className={className} />;
}

/** Full horizontal logo: symbol + THAMIZHAN ENTERPRISES. */
export function Logo({ href = "/", className = "h-8 w-auto sm:h-9" }: { href?: string; className?: string }) {
  return (
    <Link href={href} className="flex items-center" aria-label="Thamizhan Enterprises home">
      <ThemedImage name="thamizhan-logo" alt="Thamizhan Enterprises" width={5916} height={975} className={className} priority />
    </Link>
  );
}
