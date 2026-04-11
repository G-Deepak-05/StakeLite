import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Dice",
  description: "Roll over or under your target number. Provably fair dice with adjustable win chance and house edge of 1%.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
