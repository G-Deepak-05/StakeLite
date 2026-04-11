import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Mines",
  description: "Navigate a 5×5 grid of hidden mines. Pick your mine count, avoid explosions, and multiply your bet.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
