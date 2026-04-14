import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Blackjack",
  description: "Provably fair blackjack. Beat the dealer to 21. Natural blackjack pays 2.4×.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
