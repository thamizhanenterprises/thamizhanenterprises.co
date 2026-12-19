import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted variable fonts (no request to Google at runtime).
const inter = localFont({ src: "../fonts/inter-latin-wght-normal.woff2", variable: "--font-inter", weight: "100 900", display: "swap" });
const orbitron = localFont({ src: "../fonts/orbitron-latin-wght-normal.woff2", variable: "--font-orbitron", weight: "400 900", display: "swap" });
const jetbrains = localFont({ src: "../fonts/jetbrains-mono-latin-wght-normal.woff2", variable: "--font-jetbrains", weight: "100 800", display: "swap", preload: false });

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
  themeColor: "#02040a",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${orbitron.variable} ${jetbrains.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
