import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Plinko",
  description: "Drop the ball through 8 rows of pegs. Choose low, medium or high risk. Up to 29× payout on the edges.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
