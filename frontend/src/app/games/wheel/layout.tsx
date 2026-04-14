import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Wheel",
  description: "Spin the fortune wheel and win up to 19.8× your bet. Pick a color and watch it spin.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
