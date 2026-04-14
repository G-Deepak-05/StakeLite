import { Metadata } from "next";
export const metadata: Metadata = {
  title: "HiLo",
  description: "Guess if the next card is higher or lower. Variable multipliers based on probability.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
