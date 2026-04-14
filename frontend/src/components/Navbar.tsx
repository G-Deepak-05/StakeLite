"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { formatCoins } from "@/lib/utils";
import { isSoundMuted, toggleSoundMute } from "@/lib/sounds";

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => { setMuted(isSoundMuted()); }, []);

  const handleLogout = () => { logout(); router.push("/"); };
  const handleMuteToggle = () => { const next = toggleSoundMute(); setMuted(next); };

  const navLinks = [
    { href: "/leaderboard", label: "Leaderboard", icon: "🏆" }
  ];

  const logoHref = user ? "/dashboard" : "/";

  const linkClass = (href: string) =>
    `flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg whitespace-nowrap transition-all duration-150
    ${pathname === href
      ? "text-brand-400 font-semibold"
      : "text-gray-400 hover:text-white"}`;

  return (
    <nav
      className="sticky top-0 z-50 border-b"
      style={{
        background: "rgba(7, 11, 20, 0.88)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
        borderColor: "rgba(255,255,255,0.055)",
      }}
    >
      <div className="max-w-7xl mx-auto px-4 py-3.5 flex items-center justify-between gap-4">

        {/* Logo */}
        <Link href={logoHref} className="flex items-center gap-2.5 shrink-0 group">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black text-brand-400 transition-all duration-200 group-hover:shadow-[0_0_16px_rgba(16,185,129,0.4)]"
            style={{
              background: "rgba(16,185,129,0.1)",
              border: "1px solid rgba(16,185,129,0.22)",
            }}
          >
            SL
          </div>
          <span className="text-lg font-black font-display tracking-tight">
            <span className="text-gradient">Stake</span>
            <span className="text-white">Lite</span>
          </span>
        </Link>

        {/* Desktop nav links */}
        <div className="hidden lg:flex items-center gap-0.5 overflow-x-auto scrollbar-hide">
          {navLinks.map((l) => (
            <Link key={l.href} href={l.href} className={linkClass(l.href)}>
              <span className="text-xs">{l.icon}</span>
              {l.label}
            </Link>
          ))}
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <>
              <Link
                href="/dashboard"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all duration-150 hover:scale-105"
                style={{
                  background: "rgba(251,191,36,0.08)",
                  border: "1px solid rgba(251,191,36,0.16)",
                }}
              >
                <span className="text-xs">🪙</span>
                <span className="font-bold text-sm text-gold-400">{formatCoins(user.balance)}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="hidden sm:block text-sm text-gray-500 hover:text-white px-3 py-1.5 rounded-xl transition-colors hover:bg-white/5"
              >
                Logout
              </button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link href="/auth/login" className="btn-secondary text-sm py-1.5 px-4">Sign In</Link>
              <Link href="/auth/register" className="btn-primary text-sm py-1.5 px-4">Play Free</Link>
            </div>
          )}

          {/* Sound mute toggle */}
          <button
            onClick={handleMuteToggle}
            className="p-2 rounded-xl transition-colors hover:bg-white/5 text-base leading-none"
            aria-label={muted ? "Unmute sounds" : "Mute sounds"}
            title={muted ? "Unmute sounds" : "Mute sounds"}
          >
            {muted ? "🔇" : "🔊"}
          </button>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="lg:hidden p-2 rounded-xl transition-colors hover:bg-white/5"
            aria-label="Menu"
          >
            <div className="w-5 flex flex-col gap-1.5">
              <span className={`block h-0.5 bg-white rounded transition-all duration-200 ${menuOpen ? "rotate-45 translate-y-2" : ""}`} />
              <span className={`block h-0.5 bg-white rounded transition-all duration-200 ${menuOpen ? "opacity-0" : ""}`} />
              <span className={`block h-0.5 bg-white rounded transition-all duration-200 ${menuOpen ? "-rotate-45 -translate-y-2" : ""}`} />
            </div>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div
          className="lg:hidden border-t animate-fade-in"
          style={{
            background: "rgba(7, 11, 20, 0.97)",
            borderColor: "rgba(255,255,255,0.055)",
          }}
        >
          <div className="px-4 py-4 grid grid-cols-2 gap-2">
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 text-sm px-3 py-3 rounded-xl transition-all duration-150
                  ${pathname === l.href
                    ? "text-brand-400 font-semibold"
                    : "text-gray-400 hover:text-white hover:bg-white/5"}`}
              >
                <span>{l.icon}</span> {l.label}
              </Link>
            ))}
          </div>
          <div className="px-4 pb-4 border-t pt-3" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
            {user ? (
              <div className="flex items-center justify-between">
                <div
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-bold"
                  style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.16)" }}
                >
                  <span>🪙</span>
                  <span className="text-gold-400">{formatCoins(user.balance)}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="text-sm text-red-400 hover:text-red-300 px-3 py-2 rounded-xl hover:bg-white/5 transition-colors"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link href="/auth/login" onClick={() => setMenuOpen(false)}
                  className="flex-1 btn-secondary text-sm text-center py-2">Sign In</Link>
                <Link href="/auth/register" onClick={() => setMenuOpen(false)}
                  className="flex-1 btn-primary text-sm text-center py-2">Play Free</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
