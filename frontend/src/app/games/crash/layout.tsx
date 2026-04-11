import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Crash",
  description: "Watch the multiplier climb and cash out before it crashes. Provably fair crash game with animated rocket.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
