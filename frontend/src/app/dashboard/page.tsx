"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { claimDailyReward, getTransactions, clearActivity, deleteAccount } from "@/lib/api";
import { formatCoins } from "@/lib/utils";
import { Transaction } from "@/types";

const GAMES = [
  { href: "/games/dice",     icon: "🎲", name: "Dice",      desc: "Roll over or under",      accent: "#38bdf8", bg: "rgba(56,189,248,0.07)",   badge: "Classic"   },
  { href: "/games/crash",    icon: "🚀", name: "Crash",     desc: "Cash out before crash",    accent: "#fb923c", bg: "rgba(251,146,60,0.07)",   badge: "Popular"   },
  { href: "/games/coinflip", icon: "🪙", name: "Coin Flip", desc: "50/50 · 1.98×",            accent: "#fbbf24", bg: "rgba(251,191,36,0.07)",   badge: "Quick"     },
  { href: "/games/slots",    icon: "🎰", name: "Slots",     desc: "Match 3, win big",          accent: "#a78bfa", bg: "rgba(167,139,250,0.07)",  badge: "50× max"   },
  { href: "/games/roulette", icon: "🎡", name: "Roulette",  desc: "Red, black or green",       accent: "#f87171", bg: "rgba(248,113,113,0.07)",  badge: "14× green" },
  { href: "/games/mines",    icon: "💣", name: "Mines",     desc: "Navigate safe tiles",       accent: "#34d399", bg: "rgba(52,211,153,0.07)",   badge: "Strategy"  },
  { href: "/games/plinko",   icon: "🎯", name: "Plinko",    desc: "Drop & multiply",           accent: "#f472b6", bg: "rgba(244,114,182,0.07)",  badge: "29× max"   },
  { href: "/games/wheel",    icon: "🎠", name: "Wheel",     desc: "Spin for up to 19.8×",      accent: "#c084fc", bg: "rgba(192,132,252,0.07)",  badge: "New"       },
  { href: "/games/hilo",     icon: "🃏", name: "HiLo",      desc: "Higher or lower?",          accent: "#22d3ee", bg: "rgba(34,211,238,0.07)",   badge: "New"       },
  { href: "/games/keno",     icon: "🔢", name: "Keno",      desc: "Pick 5, win up to 500×",    accent: "#fb7185", bg: "rgba(251,113,133,0.07)",  badge: "New"       },
];

const TX_ICON: Record<string, string> = {
  BET:          "↓",
  WIN:          "↑",
  DAILY_REWARD: "✨",
  SIGNUP_BONUS: "🎁",
};
const TX_COLOR: Record<string, string> = {
  BET:          "text-red-400",
  WIN:          "text-brand-400",
  DAILY_REWARD: "text-gold-400",
  SIGNUP_BONUS: "text-brand-400",
};

export default function DashboardPage() {
  const { user, updateBalance, logout } = useAuth();
  const router = useRouter();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [claimLoading, setClaimLoading] = useState(false);
  const [activityLoading, setActivityLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [showClearActivityModal, setShowClearActivityModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);

  useEffect(() => {
    if (!user) { router.replace("/"); return; }
    getTransactions().then(setTransactions).catch(() => {});
  }, [user, router]);

  const handleDailyReward = async () => {
    setClaimLoading(true);
    try {
      const newBalance = await claimDailyReward();
      updateBalance(newBalance);
      toast.success("Daily reward claimed! +100 coins");
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "Try again later");
    } finally {
      setClaimLoading(false);
    }
  };

  const executeClearActivity = async () => {
    setActivityLoading(true);
    try {
      await clearActivity();
      setTransactions([]);
      toast.success("Activity cleared");
    } catch (err) {
      toast.error("Failed to clear activity");
    } finally {
      setActivityLoading(false);
    }
  };

  const handleClearActivity = () => setShowClearActivityModal(true);

  const executeDeleteAccount = async () => {
    setDeleteLoading(true);
    try {
      await deleteAccount();
      toast.success("Account deleted");
      logout();
      router.replace("/");
    } catch (err) {
      toast.error("Failed to delete account");
      setDeleteLoading(false);
    }
  };

  const handleDeleteAccount = () => setShowDeleteAccountModal(true);

  if (!user) return null;

  const wins  = transactions.filter(t => t.type === "WIN").length;
  const bets  = transactions.filter(t => t.type === "BET").length;
  const winRate = bets > 0 ? Math.round((wins / bets) * 100) : 0;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">

        {/* ── Balance card ── */}
        <div
          className="relative rounded-2xl p-8 overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #0d1e18 0%, #0d1425 60%, #110d20 100%)",
            border: "1px solid rgba(16,185,129,0.15)",
            boxShadow: "0 8px 40px rgba(0,0,0,0.4), 0 0 60px rgba(16,185,129,0.04)",
          }}
        >
          {/* Background glow */}
          <div
            className="absolute top-0 right-0 w-64 h-64 rounded-full pointer-events-none"
            style={{ background: "radial-gradient(ellipse, rgba(16,185,129,0.08) 0%, transparent 70%)", filter: "blur(40px)" }}
          />
          <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <p className="text-gray-400 text-xs font-medium uppercase tracking-widest mb-2">Balance</p>
              <div className="flex items-baseline gap-3 mb-1">
                <span className="text-5xl sm:text-6xl font-black font-display text-gradient-gold">
                  {formatCoins(user.balance)}
                </span>
                <span className="text-gold-500 text-xl">🪙</span>
              </div>
              <p className="text-gray-600 text-xs mt-1">{user.email}</p>
            </div>
            <div className="flex flex-col gap-3 w-full sm:w-auto sm:min-w-[220px]">
              <button
                onClick={handleDailyReward}
                disabled={claimLoading}
                className="btn-primary whitespace-nowrap w-full justify-center"
              >
                {claimLoading ? "Claiming…" : "✨ Claim Daily +100"}
              </button>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="stat-box">
                  <div className="text-lg font-bold text-white font-display">{bets}</div>
                  <div className="text-xs text-gray-500">Bets</div>
                </div>
                <div className="stat-box">
                  <div className="text-lg font-bold text-brand-400 font-display">{wins}</div>
                  <div className="text-xs text-gray-500">Wins</div>
                </div>
                <div className="stat-box">
                  <div className="text-lg font-bold text-gold-400 font-display">{winRate}%</div>
                  <div className="text-xs text-gray-500">Rate</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── Games ── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold font-display text-white">Games</h2>
            <span className="text-xs text-gray-600">10 available</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {GAMES.map((g) => (
              <Link
                key={g.href}
                href={g.href}
                className="card-hover group"
                style={{ background: `linear-gradient(145deg, ${g.bg} 0%, #0d1425 65%)` }}
              >
                <div className="flex items-start justify-between mb-3">
                  <span className="text-3xl">{g.icon}</span>
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: `${g.accent}18`,
                      color: g.accent,
                      border: `1px solid ${g.accent}30`,
                    }}
                  >
                    {g.badge}
                  </span>
                </div>
                <div className="font-bold text-white text-sm mb-1">{g.name}</div>
                <div className="text-xs text-gray-500">{g.desc}</div>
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
                <div className="text-xs text-gray-600">{g.desc}</div>
              </div>
            ))}
            
          </div>
        </div>

        {/* ── Transactions ── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold font-display text-white">Recent Activity</h2>
            {transactions.length > 0 && (
              <button
                onClick={handleClearActivity}
                disabled={activityLoading}
                className="text-xs text-red-400 hover:text-red-300 transition px-3 py-1 rounded bg-red-400/10 hover:bg-red-400/20"
              >
                {activityLoading ? "Clearing..." : "Clear Activity"}
              </button>
            )}
          </div>
          <div className="card">
            {transactions.length === 0 ? (
              <div className="text-center py-10">
                <div className="text-4xl mb-3">🎲</div>
                <p className="text-gray-500 text-sm">No activity yet — start playing!</p>
              </div>
            ) : (
              <div className="divide-y" style={{ borderColor: "rgba(255,255,255,0.04)" }}>
                {transactions.slice(0, 15).map((t) => (
                  <div key={t.id} className="flex items-center justify-between py-3 text-sm">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
                        style={{
                          background: t.amount >= 0 ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                          color: t.amount >= 0 ? "#34d399" : "#f87171",
                        }}
                      >
                        {TX_ICON[t.type] ?? "·"}
                      </div>
                      <span className="text-gray-400 capitalize text-xs">
                        {t.type.toLowerCase().replace("_", " ")}
                      </span>
                    </div>
                    <span className={`font-semibold tabular-nums ${TX_COLOR[t.type] ?? "text-gray-300"}`}>
                      {t.amount >= 0 ? "+" : ""}{formatCoins(t.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Account Settings ── */}
        <div className="pt-8 mb-4 border-t border-[rgba(255,255,255,0.05)]">
          <h2 className="text-lg font-bold font-display text-white mb-4">Account Settings</h2>
          <div className="card border border-red-500/20 bg-red-500/5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-red-400 font-bold mb-1">Delete Account</h3>
                <p className="text-xs text-gray-500">Permanently delete your account and all associated data. This action cannot be undone.</p>
              </div>
              <button
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
                className="bg-red-500 hover:bg-red-600 text-white text-xs font-bold px-4 py-2 rounded transition"
              >
                {deleteLoading ? "Deleting..." : "Delete Account"}
              </button>
            </div>
          </div>
        </div>

        {/* ── Modals ── */}
        {showClearActivityModal && (
          <div className="fixed inset-0 flex items-center justify-center z-[10000] bg-black/80 backdrop-blur-sm">
            <div className="bg-[#0d1425] border border-[rgba(255,255,255,0.08)] shadow-[0_10px_40px_rgba(0,0,0,0.8)] rounded-2xl p-6 max-w-sm w-full mx-4">
              <div className="text-center mb-6">
                <h3 className="text-white font-bold font-display text-xl mb-2">Clear Activity?</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Are you sure you want to clear your recent activity?
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowClearActivityModal(false)}
                  className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-white rounded-xl transition text-sm font-bold"
                >
                  Keep
                </button>
                <button
                  onClick={() => { setShowClearActivityModal(false); executeClearActivity(); }}
                  className="flex-1 py-2.5 bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/20 hover:border-red-500 rounded-xl transition text-sm font-bold"
                >
                  Clear
                </button>
              </div>
            </div>
          </div>
        )}

        {showDeleteAccountModal && (
          <div className="fixed inset-0 flex items-center justify-center z-[10000] bg-black/80 backdrop-blur-sm">
            <div className="bg-[#0d1425] border border-red-500/30 shadow-[0_0_40px_rgba(239,68,68,0.15)] rounded-2xl p-6 max-w-sm w-full mx-4">
              <div className="text-center mb-6">
                <div className="w-14 h-14 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center text-2xl mx-auto mb-4 border border-red-500/20">
                  ⚠️
                </div>
                <h3 className="text-white font-bold font-display text-xl mb-2">Delete Account?</h3>
                <p className="text-red-300/80 text-sm leading-relaxed">
                  Permanently delete your account and all data? This action cannot be undone.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowDeleteAccountModal(false)}
                  className="flex-1 py-2.5 bg-gray-800 hover:bg-gray-700 text-white rounded-xl transition text-sm font-bold"
                >
                  Cancel
                </button>
                <button
                  onClick={() => { setShowDeleteAccountModal(false); executeDeleteAccount(); }}
                  className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white rounded-xl transition text-sm font-bold shadow-[0_0_15px_rgba(239,68,68,0.3)]"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
