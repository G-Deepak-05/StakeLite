"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

const GAMES = [
  { icon: "🎲", name: "Dice",      desc: "Roll over or under your target",   href: "/games/dice",     color: "from-blue-500/20 to-blue-600/5" },
  { icon: "📈", name: "Crash",     desc: "Cash out before the rocket crashes",href: "/games/crash",    color: "from-orange-500/20 to-orange-600/5" },
  { icon: "🪙", name: "Coin Flip", desc: "Heads or tails — 1.98× payout",    href: "/games/coinflip", color: "from-yellow-500/20 to-yellow-600/5" },
  { icon: "🎰", name: "Slots",     desc: "Spin 3 reels, match for big wins",  href: "/games/slots",    color: "from-purple-500/20 to-purple-600/5" },
  { icon: "🎡", name: "Roulette",  desc: "Red, black, or green — your call",  href: "/games/roulette", color: "from-red-500/20 to-red-600/5" },
  { icon: "💣", name: "Mines",     desc: "Reveal safe tiles, avoid the mines",href: "/games/mines",    color: "from-brand-500/20 to-brand-600/5" },
  { icon: "🎯", name: "Plinko",    desc: "Drop the ball, multiply your bet",  href: "/games/plinko",   color: "from-pink-500/20 to-pink-600/5" },
];

const STATS = [
  { label: "Games Available", value: "7" },
  { label: "Starting Coins",  value: "1,000" },
  { label: "Daily Reward",    value: "+100" },
  { label: "House Edge",      value: "1%" },
];

export default function HomePage() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user) router.replace("/dashboard");
  }, [user, router]);

  return (
    <main className="min-h-screen bg-hero-gradient">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4 max-w-7xl mx-auto">
        <span className="text-2xl font-black">
          <span className="text-gradient">Stake</span>
          <span className="text-white">Lite</span>
        </span>
        <div className="flex gap-3">
          <Link href="/auth/login" className="btn-secondary text-sm py-2 px-4">Sign In</Link>
          <Link href="/auth/register" className="btn-primary text-sm py-2 px-4">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="text-center px-4 pt-20 pb-16 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/20 rounded-full px-4 py-1.5 text-sm text-brand-400 mb-6">
          <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
          Virtual coins only · No real money
        </div>

        <h1 className="text-5xl sm:text-7xl font-black mb-6 leading-tight">
          <span className="text-gradient">Casino Games</span>
          <br />
          <span className="text-white">Without the Risk</span>
        </h1>

        <p className="text-gray-400 text-lg sm:text-xl max-w-2xl mx-auto mb-10">
          Play provably fair casino games with virtual coins.
          Start with <span className="text-white font-semibold">1,000 free coins</span>, climb the leaderboard, and have fun.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/auth/register" className="btn-primary text-lg px-10 py-3.5">
            Play for Free →
          </Link>
          <Link href="/leaderboard" className="btn-secondary text-lg px-10 py-3.5">
            View Leaderboard
          </Link>
        </div>
      </section>

      {/* Stats */}
      <section className="max-w-4xl mx-auto px-4 mb-20">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {STATS.map((s) => (
            <div key={s.label} className="stat-box">
              <div className="text-2xl font-black text-gradient mb-1">{s.value}</div>
              <div className="text-xs text-gray-500">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Games grid */}
      <section className="max-w-6xl mx-auto px-4 pb-24">
        <h2 className="text-2xl font-bold text-center text-white mb-2">All Games</h2>
        <p className="text-gray-500 text-center text-sm mb-10">Provably fair · Instant results · No sign-up required to browse</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {GAMES.map((g) => (
            <Link key={g.name} href="/auth/register"
              className={`card-hover bg-gradient-to-br ${g.color} border border-surface-600 group`}>
              <div className="text-4xl mb-3">{g.icon}</div>
              <div className="font-bold text-white mb-1 group-hover:text-brand-400 transition-colors">{g.name}</div>
              <div className="text-xs text-gray-500">{g.desc}</div>
            </Link>
          ))}
          {/* Placeholder — more coming */}
          <div className="card border-dashed border-surface-600 flex flex-col items-center justify-center text-center opacity-50">
            <div className="text-3xl mb-2">🔒</div>
            <div className="text-sm text-gray-500">More coming soon</div>
          </div>
        </div>
      </section>

      {/* Provably fair section */}
      <section className="border-t border-surface-700 py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="text-4xl mb-4">🔐</div>
          <h2 className="text-2xl font-bold mb-3">Provably Fair</h2>
          <p className="text-gray-400 mb-6">
            Every game outcome is verifiable using SHA-256 hashing. The server seed hash is revealed before each bet so you can verify the result was not manipulated.
          </p>
          <code className="block bg-surface-700 rounded-lg px-4 py-3 text-sm text-gray-300 font-mono">
            SHA256(serverSeed + &quot;:&quot; + clientSeed + &quot;:&quot; + nonce)
          </code>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-surface-700 py-8 px-4 text-center text-xs text-gray-600">
        <p className="mb-1">⚠️ StakeLite is a virtual platform. No real money, no real gambling, no withdrawals.</p>
        <p>Built for educational &amp; portfolio purposes only.</p>
      </footer>
    </main>
  );
}
