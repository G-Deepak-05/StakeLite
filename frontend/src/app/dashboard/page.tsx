"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { claimDailyReward, getTransactions } from "@/lib/api";
import { formatCoins } from "@/lib/utils";
import { Transaction } from "@/types";

const GAMES = [
  { href: "/games/dice",     icon: "🎲", name: "Dice",      desc: "Roll over or under your target",    badge: "Classic"  },
  { href: "/games/crash",    icon: "📈", name: "Crash",     desc: "Cash out before it crashes",        badge: "Popular"  },
  { href: "/games/coinflip", icon: "🪙", name: "Coin Flip", desc: "Heads or tails — 1.98×",            badge: "Quick"    },
  { href: "/games/slots",    icon: "🎰", name: "Slots",     desc: "Match 3 reels for big payouts",     badge: "50× max"  },
  { href: "/games/roulette", icon: "🎡", name: "Roulette",  desc: "Red, black or green",               badge: "14× green"},
  { href: "/games/mines",    icon: "💣", name: "Mines",     desc: "Avoid mines, multiply your bet",    badge: "Strategy" },
  { href: "/games/plinko",   icon: "🎯", name: "Plinko",    desc: "Drop the ball, watch it multiply",  badge: "New"      },
];

const TX_COLOR: Record<string, string> = {
  BET:          "text-red-400",
  WIN:          "text-brand-400",
  DAILY_REWARD: "text-yellow-400",
  SIGNUP_BONUS: "text-brand-400",
};

export default function DashboardPage() {
  const { user, updateBalance } = useAuth();
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [claimLoading, setClaimLoading] = useState(false);

  useEffect(() => {
    if (!user) { router.replace("/auth/login"); return; }
    getTransactions().then(setTransactions).catch(() => {});
  }, [user, router]);

  const handleDailyReward = async () => {
    setClaimLoading(true);
    try {
      const newBalance = await claimDailyReward();
      updateBalance(newBalance);
      toast.success("Daily reward claimed! +100 coins 🎉");
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "Try again later");
    } finally {
      setClaimLoading(false);
    }
  };

  if (!user) return null;

  const wins  = transactions.filter(t => t.type === "WIN").length;
  const bets  = transactions.filter(t => t.type === "BET").length;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">

        {/* Balance card */}
        <div className="card bg-gradient-to-br from-surface-800 to-surface-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="text-gray-400 text-sm mb-1">Your Balance</p>
            <p className="text-5xl font-black text-gradient">🪙 {formatCoins(user.balance)}</p>
            <p className="text-gray-600 text-xs mt-2">{user.email}</p>
          </div>
          <div className="flex flex-col gap-3 w-full sm:w-auto">
            <button onClick={handleDailyReward} disabled={claimLoading} className="btn-primary whitespace-nowrap">
              {claimLoading ? "Claiming…" : "✨ Claim Daily +100"}
            </button>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="bg-surface-700 rounded-lg px-4 py-2">
                <div className="text-lg font-bold text-white">{bets}</div>
                <div className="text-xs text-gray-500">Bets</div>
              </div>
              <div className="bg-surface-700 rounded-lg px-4 py-2">
                <div className="text-lg font-bold text-brand-400">{wins}</div>
                <div className="text-xs text-gray-500">Wins</div>
              </div>
            </div>
          </div>
        </div>

        {/* Games */}
        <div>
          <h2 className="text-lg font-bold text-white mb-4">Games</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {GAMES.map((g) => (
              <Link key={g.href} href={g.href} className="card-hover group">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-3xl">{g.icon}</span>
                  <span className="badge badge-green text-xs">{g.badge}</span>
                </div>
                <div className="font-bold text-white group-hover:text-brand-400 transition-colors mb-1">{g.name}</div>
                <div className="text-xs text-gray-500">{g.desc}</div>
              </Link>
            ))}
          </div>
        </div>

        {/* Recent transactions */}
        <div>
          <h2 className="text-lg font-bold text-white mb-4">Recent Transactions</h2>
          <div className="card">
            {transactions.length === 0 ? (
              <p className="text-gray-500 text-sm text-center py-4">No transactions yet. Start playing!</p>
            ) : (
              <div className="divide-y divide-surface-700">
                {transactions.slice(0, 15).map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-3 text-sm">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${t.amount >= 0 ? "bg-brand-500" : "bg-red-500"}`} />
                      <span className="text-gray-400 capitalize">{t.type.toLowerCase().replace("_", " ")}</span>
                    </div>
                    <span className={`font-semibold ${TX_COLOR[t.type] ?? "text-gray-300"}`}>
                      {t.amount >= 0 ? "+" : ""}{formatCoins(t.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}
