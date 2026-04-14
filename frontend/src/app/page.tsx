"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Navbar from "@/components/Navbar";

const GAMES = [
  { icon: "🎲", name: "Dice",      desc: "Roll over or under your target",    href: "/games/dice",     accent: "#38bdf8", bg: "rgba(56,189,248,0.07)" },
  { icon: "🚀", name: "Crash",     desc: "Cash out before the rocket crashes", href: "/games/crash",    accent: "#fb923c", bg: "rgba(251,146,60,0.07)" },
  { icon: "🪙", name: "Coin Flip", desc: "50/50 chance · 1.98× payout",       href: "/games/coinflip", accent: "#fbbf24", bg: "rgba(251,191,36,0.07)" },
  { icon: "🎰", name: "Slots",     desc: "Match 3 reels for big wins",         href: "/games/slots",    accent: "#a78bfa", bg: "rgba(167,139,250,0.07)" },
  { icon: "🎡", name: "Roulette",  desc: "Red, black, or green — your call",   href: "/games/roulette", accent: "#f87171", bg: "rgba(248,113,113,0.07)" },
  { icon: "💣", name: "Mines",     desc: "Navigate safe tiles, multiply up",   href: "/games/mines",    accent: "#34d399", bg: "rgba(52,211,153,0.07)" },
  { icon: "🎯", name: "Plinko",    desc: "Drop the ball, watch it multiply",   href: "/games/plinko",   accent: "#f472b6", bg: "rgba(244,114,182,0.07)" },
  { icon: "🎠", name: "Wheel",     desc: "Spin for up to 19.8× — pick a color", href: "/games/wheel",  accent: "#c084fc", bg: "rgba(192,132,252,0.07)" },
  { icon: "🃏", name: "HiLo",      desc: "Higher or lower? Variable odds",    href: "/games/hilo",     accent: "#22d3ee", bg: "rgba(34,211,238,0.07)" },
  { icon: "🔢", name: "Keno",      desc: "Pick 5 numbers, win up to 500×",    href: "/games/keno",     accent: "#fb7185", bg: "rgba(251,113,133,0.07)" },
];

const STATS = [
  { label: "Games",         value: "10",     icon: "🎮" },
  { label: "Starting Coins",value: "1,000",  icon: "🪙" },
  { label: "Daily Reward",  value: "+100",   icon: "✨" },
  { label: "House Edge",    value: "1%",     icon: "🔐" },
];

export default function HomePage() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  return (
    <main className="min-h-screen">
      <Navbar />

      {/* ── Hero ── */}
      <section className="relative text-center px-4 pt-28 pb-24 max-w-5xl mx-auto">
        {/* Ambient glow orbs */}
        <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
          <div
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-2/3 w-[700px] h-[400px] rounded-full"
            style={{ background: "radial-gradient(ellipse, rgba(16,185,129,0.18) 0%, transparent 70%)", filter: "blur(70px)" }}
          />
          <div
            className="absolute top-1/3 right-[10%] w-[280px] h-[280px] rounded-full"
            style={{ background: "radial-gradient(ellipse, rgba(139,92,246,0.12) 0%, transparent 70%)", filter: "blur(80px)" }}
          />
          <div
            className="absolute top-2/3 left-[8%] w-[220px] h-[220px] rounded-full"
            style={{ background: "radial-gradient(ellipse, rgba(56,189,248,0.08) 0%, transparent 70%)", filter: "blur(80px)" }}
          />
        </div>

        <div
          className="inline-flex items-center gap-2.5 rounded-full px-5 py-2 text-sm text-brand-400 mb-10 font-medium"
          style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.16)" }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse inline-block" />
          Virtual coins only · No real money
        </div>

        <h1 className="text-6xl sm:text-8xl font-black mb-6 leading-[0.88] tracking-tighter font-display">
          <span className="text-gradient">Casino Games</span>
          <br />
          <span className="text-white">Without the Risk</span>
        </h1>

        <p className="text-gray-400 text-lg sm:text-xl max-w-2xl mx-auto mb-12 leading-relaxed">
          Play 10 provably fair casino games with virtual coins.
          Start with{" "}
          <span className="text-white font-semibold">1,000 free coins</span>{" "}
          — no signup required.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
          <Link href="/auth/register" className="btn-primary text-base px-10 py-3.5">
            Create Account →
          </Link>
          <Link href="/games/dice" className="btn-secondary text-base px-10 py-3.5">
            Play as Guest
          </Link>
        </div>
      </section>

      {/* ── Stats ── */}
      <section className="max-w-4xl mx-auto px-4 mb-24">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STATS.map((s) => (
            <div key={s.label} className="card text-center py-5">
              <div className="text-2xl mb-2">{s.icon}</div>
              <div className="text-2xl font-black text-gradient font-display mb-1">{s.value}</div>
              <div className="text-xs text-gray-500 font-medium">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Games grid ── */}
      <section className="max-w-6xl mx-auto px-4 pb-28">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-black font-display text-white mb-3">All Games</h2>
          <p className="text-gray-500 text-sm">Provably fair · Instant results · Play as guest, no sign-up needed</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {GAMES.map((g) => (
            <Link
              key={g.name}
              href={g.href}
              className="card-hover group relative"
              style={{ background: `linear-gradient(145deg, ${g.bg} 0%, #0d1425 60%)` }}
            >
              {/* Accent dot */}
              <div
                className="absolute top-4 right-4 w-2 h-2 rounded-full opacity-60"
                style={{ background: g.accent, boxShadow: `0 0 8px ${g.accent}` }}
              />
              <div className="text-4xl mb-4">{g.icon}</div>
              <div
                className="font-bold text-white mb-1.5 group-hover:transition-colors text-sm"
                style={{ color: "white" }}
              >
                {g.name}
              </div>
              <div className="text-xs text-gray-500 leading-relaxed">{g.desc}</div>
            </Link>
          ))}

          {/* Coming Soon */}
          {[
            { name: "Blackjack", icon: "♠️", desc: "Beat the dealer to 21" },
            { name: "Tower", icon: "🗼", desc: "Climb higher, risk more" }
          ].map((g) => (
            <div
              key={g.name}
              className="border border-[rgba(255,255,255,0.04)] rounded-2xl p-6 relative opacity-50 grayscale transition-all duration-300 pointer-events-none"
              style={{ background: `linear-gradient(145deg, rgba(255,255,255,0.02) 0%, #0d1425 60%)` }}
            >
              <div className="absolute top-4 right-4 w-2 h-2 rounded-full opacity-30 bg-gray-500" />
              <div className="text-4xl mb-4 opacity-70">{g.icon}</div>
              <div className="font-bold text-gray-400 mb-1.5 text-sm flex items-center gap-2">
                {g.name}
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase border border-gray-600/30 text-gray-400" style={{ background: "rgba(255,255,255,0.05)" }}>Soon</span>
              </div>
              <div className="text-xs text-gray-600 leading-relaxed">{g.desc}</div>
            </div>
          ))}

        </div>
      </section>

      {/* ── Provably fair ── */}
      <section className="border-t py-24 px-4" style={{ borderColor: "rgba(255,255,255,0.055)" }}>
        <div className="max-w-3xl mx-auto text-center">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl text-3xl mb-6 mx-auto"
            style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)" }}
          >
            🔐
          </div>
          <h2 className="text-2xl font-bold font-display mb-4">Provably Fair</h2>
          <p className="text-gray-400 mb-8 leading-relaxed max-w-xl mx-auto">
            Every outcome is verifiable using SHA-256 hashing. The server seed hash is revealed before each bet — you can always verify results were not manipulated.
          </p>
          <div
            className="rounded-xl px-5 py-4 text-sm text-gray-300 font-mono text-left max-w-lg mx-auto"
            style={{ background: "rgba(15,21,40,0.6)", border: "1px solid rgba(255,255,255,0.07)" }}
          >
            <span className="text-brand-400">SHA256</span>
            {`(serverSeed + ":" + clientSeed + ":" + nonce)`}
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t py-10 px-4 text-center" style={{ borderColor: "rgba(255,255,255,0.055)" }}>
        <div className="flex items-center justify-center gap-2 mb-3">
          <div
            className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-black text-brand-400"
            style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)" }}
          >
            SL
          </div>
          <span className="font-black font-display text-sm">
            <span className="text-gradient">Stake</span>
            <span className="text-white">Lite</span>
          </span>
        </div>
        <p className="text-xs text-gray-600 mb-1">Virtual platform · No real money · No real gambling · No withdrawals</p>
        <p className="text-xs text-gray-700">Built for educational &amp; portfolio purposes only</p>
      </footer>
    </main>
  );
}
