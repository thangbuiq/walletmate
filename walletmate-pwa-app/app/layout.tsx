import type { Metadata, Viewport } from "next";
import { Doto, Handjet, Space_Grotesk, Space_Mono } from "next/font/google";
import "./globals.css";
import "./design.css";
import { Providers } from "@/components/shared/providers";
import { PALETTE_BOOT_SCRIPT, PALETTE_CSS } from "@/lib/palette";

// Dot-matrix display type. Doto has no Vietnamese glyphs, Handjet does.
const doto = Doto({
  subsets: ["latin", "latin-ext"],
  variable: "--font-doto",
  // Roundness: draws the matrix with round dots instead of square pixels.
  axes: ["ROND"],
  display: "swap",
});

const handjet = Handjet({
  subsets: ["latin", "vietnamese"],
  variable: "--font-handjet",
  // Element shape and grid: what turns its pixels into dots.
  axes: ["ELSH", "ELGR"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "vietnamese"],
  variable: "--font-grotesk",
  display: "swap",
});

const spaceMono = Space_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-space-mono",
  display: "swap",
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "walletmate",
  description: "Your AI-powered personal finance companion",
  applicationName: "walletmate",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "walletmate",
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Matches the app background so the iOS status bar area blends in.
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#080f10" },
    { media: "(prefers-color-scheme: light)", color: "#f7f8fc" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PALETTE_BOOT_SCRIPT }} />
        {/* Theme palettes, generated from lib/palette.ts */}
        <style dangerouslySetInnerHTML={{ __html: PALETTE_CSS }} />
      </head>
      <body
        className={`${doto.variable} ${handjet.variable} ${spaceGrotesk.variable} ${spaceMono.variable} min-h-screen bg-background text-foreground antialiased font-sans`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
