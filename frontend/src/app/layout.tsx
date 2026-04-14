import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { ToasterProvider } from "@/components/ToasterProvider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const BASE_URL = "https://stakelite.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "StakeLite — Virtual Casino Platform",
    template: "%s | StakeLite",
  },
  description:
    "Play provably fair casino games — Dice, Crash, Slots, Roulette, Mines, Plinko and more. Virtual coins only. No real money. Built for fun and learning.",
  keywords: [
    "virtual casino", "provably fair", "dice game", "crash game",
    "slots", "roulette", "mines", "plinko", "coin flip", "free casino",
    "virtual betting", "no real money casino",
  ],
  authors: [{ name: "StakeLite" }],
  creator: "StakeLite",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: BASE_URL,
    siteName: "StakeLite",
    title: "StakeLite — Virtual Casino Platform",
    description:
      "7 provably fair casino games with virtual coins. Start with 1,000 free coins. No real money — just fun.",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "StakeLite" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "StakeLite — Virtual Casino Platform",
    description: "Play 7 provably fair games with virtual coins. Free to play.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${spaceGrotesk.variable} font-sans`}>
        <AuthProvider>
          {children}
          <ToasterProvider />
        </AuthProvider>
      </body>
    </html>
  );
}
