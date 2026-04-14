import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Tower",
  description: "Climb as high as you dare. 3 tiles per floor, 1 hidden bomb. Survive all 8 floors for 24×.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
