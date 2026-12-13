import type { Metadata, Viewport } from "next";
import {
  Playfair_Display,
  DM_Sans,
  IBM_Plex_Mono,
  Doto,
  Space_Grotesk,
  Space_Mono,
} from "next/font/google";
import "./globals.css";
import "./nothing.css";
import { Providers } from "@/components/shared/providers";
import { PALETTE_BOOT_SCRIPT, PALETTE_CSS } from "@/lib/palette";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
  weight: ["400", "500"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
  weight: ["400", "500"],
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
  weight: ["400", "500"],
});

// Used by the Nothing theme only, so they are not preloaded.
const doto = Doto({
  subsets: ["latin", "latin-ext"],
  variable: "--font-doto",
  display: "swap",
  preload: false,
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin", "vietnamese"],
  variable: "--font-grotesk",
  display: "swap",
  preload: false,
});

const spaceMono = Space_Mono({
  subsets: ["latin", "vietnamese"],
  variable: "--font-space-mono",
  display: "swap",
  weight: ["400", "700"],
  preload: false,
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
        className={`${playfair.variable} ${dmSans.variable} ${ibmPlexMono.variable} ${doto.variable} ${spaceGrotesk.variable} ${spaceMono.variable} min-h-screen bg-background text-foreground antialiased font-sans`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
