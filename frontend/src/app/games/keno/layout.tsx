import { Metadata } from "next";
export const metadata: Metadata = {
  title: "Keno",
  description: "Pick 5 lucky numbers from 1–20 and match the draw. Win up to 500× your bet.",
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
