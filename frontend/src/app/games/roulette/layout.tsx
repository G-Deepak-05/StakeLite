import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Roulette",
  description: "Bet on red, black or green. Green pays 14×. Provably fair European roulette with numbers 0–36.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
