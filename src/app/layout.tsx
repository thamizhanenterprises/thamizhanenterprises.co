import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./brand-fonts.css";
import "./globals.css";

// Brand fonts: Sailors (display) + Proxima Nova Condensed (text).
// Both are commercial, so they load from /public/fonts only once licensed files
// are added (see src/app/brand-fonts.css). Until then these free, self-hosted
// look-alikes are used: Saira (for Sailors) and Barlow Semi Condensed (for Proxima Nova Condensed).
const displayFallback = localFont({
  src: "../fonts/saira-latin-standard-normal.woff2",
  variable: "--font-display-fallback",
  weight: "100 900",
  display: "swap",
});
const textFallback = localFont({
  src: [
    { path: "../fonts/barlow-semi-condensed-latin-400-normal.woff2", weight: "400" },
    { path: "../fonts/barlow-semi-condensed-latin-500-normal.woff2", weight: "500" },
    { path: "../fonts/barlow-semi-condensed-latin-600-normal.woff2", weight: "600" },
    { path: "../fonts/barlow-semi-condensed-latin-700-normal.woff2", weight: "700" },
  ],
  variable: "--font-text-fallback",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Thamizhan Enterprises — Railway intelligence from Tamil Nadu",
    template: "%s · Thamizhan Enterprises",
  },
  description:
    "Thamizhan Enterprises builds railway data, routing, delay analytics and maintenance block planning tools for Tamil Nadu's rail network.",
  keywords: ["Thamizhan Enterprises", "railway", "train delay", "block planner", "Tamil Nadu", "Chennai"],
  openGraph: {
    title: "Thamizhan Enterprises",
    description: "Railway intelligence, built in Tamil Nadu.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

// Runs before first paint so the page never flashes the wrong theme.
// Order: the visitor's saved choice → their device setting → dark.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");var d=t?t==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){document.documentElement.classList.add("dark")}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${displayFallback.variable} ${textFallback.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
