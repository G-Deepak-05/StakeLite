import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Slots",
  description: "Spin 3 reels and match symbols for up to 50× payout. Provably fair slot machine with 6 symbols.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
