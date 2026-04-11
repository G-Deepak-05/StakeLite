"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { formatCoins } from "@/lib/utils";

const NAV_LINKS = [
  { href: "/games/dice",     label: "Dice",     icon: "🎲" },
  { href: "/games/crash",    label: "Crash",    icon: "📈" },
  { href: "/games/coinflip", label: "Coin Flip",icon: "🪙" },
  { href: "/games/slots",    label: "Slots",    icon: "🎰" },
  { href: "/games/roulette", label: "Roulette", icon: "🎡" },
  { href: "/games/mines",    label: "Mines",    icon: "💣" },
  { href: "/games/plinko",   label: "Plinko",   icon: "🎯" },
  { href: "/leaderboard",    label: "Leaderboard", icon: "🏆" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => { logout(); router.push("/"); };

  return (
    <nav className="bg-surface-800/80 backdrop-blur-md border-b border-surface-700 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/dashboard" className="text-xl font-black shrink-0">
          <span className="text-gradient">Stake</span>
          <span className="text-white">Lite</span>
        </Link>

        {/* Desktop links */}
        <div className="hidden lg:flex items-center gap-1 overflow-x-auto scrollbar-hide">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg whitespace-nowrap transition-colors
                ${pathname === l.href
                  ? "bg-brand-500/10 text-brand-400 font-medium"
                  : "text-gray-400 hover:text-white hover:bg-surface-700"}`}>
              <span>{l.icon}</span> {l.label}
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 shrink-0">
          {user && (
            <Link href="/dashboard"
              className="flex items-center gap-1.5 bg-surface-700 hover:bg-surface-600 px-3 py-1.5 rounded-lg transition-colors">
              <span className="text-yellow-400 text-sm">🪙</span>
              <span className="font-bold text-sm text-white">{formatCoins(user.balance)}</span>
            </Link>
          )}
          <button onClick={handleLogout}
            className="hidden sm:block text-sm text-gray-400 hover:text-white px-3 py-1.5 rounded-lg hover:bg-surface-700 transition-colors">
            Logout
          </button>

          {/* Mobile hamburger */}
          <button onClick={() => setMenuOpen(!menuOpen)}
            className="lg:hidden p-2 rounded-lg hover:bg-surface-700 transition-colors">
            <div className={`w-5 h-0.5 bg-white transition-all ${menuOpen ? "rotate-45 translate-y-1.5" : ""}`} />
            <div className={`w-5 h-0.5 bg-white my-1 transition-all ${menuOpen ? "opacity-0" : ""}`} />
            <div className={`w-5 h-0.5 bg-white transition-all ${menuOpen ? "-rotate-45 -translate-y-1.5" : ""}`} />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="lg:hidden border-t border-surface-700 bg-surface-800 px-4 py-3 grid grid-cols-2 gap-2 animate-fade-in">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 text-sm px-3 py-2.5 rounded-lg transition-colors
                ${pathname === l.href ? "bg-brand-500/10 text-brand-400" : "text-gray-400 hover:text-white hover:bg-surface-700"}`}>
              <span>{l.icon}</span> {l.label}
            </Link>
          ))}
          <button onClick={handleLogout}
            className="col-span-2 text-sm text-red-400 hover:text-red-300 px-3 py-2.5 rounded-lg hover:bg-surface-700 transition-colors text-left">
            Logout
          </button>
        </div>
      )}
    </nav>
  );
}
