"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { getLeaderboard } from "@/lib/api";
import { formatCoins } from "@/lib/utils";
import { LeaderboardEntry } from "@/types";

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  const masked = name.length > 2 ? name.slice(0, 2) + "***" : name[0] + "**";
  return `${masked}@${domain}`;
}

function getRankFlair(rank: number): { label: string; icon: string; color: string } {
  if (rank === 1) return { label: "Legend",      icon: "👑", color: "#fbbf24" };
  if (rank === 2) return { label: "High Roller",  icon: "💎", color: "#94a3b8" };
  if (rank === 3) return { label: "Whale",         icon: "🐳", color: "#f97316" };
  if (rank <= 5)  return { label: "Grinder",       icon: "🔥", color: "#ef4444" };
  if (rank <= 10) return { label: "Degenerate",    icon: "🎲", color: "#a78bfa" };
  return           { label: "Rookie",       icon: "🌱", color: "#6b7280" };
}

// Podium order: 2nd (left), 1st (centre), 3rd (right)
const PODIUM_SLOTS = [
  { rankIndex: 1, podiumH: 80,  crown: "🥈", accentColor: "#94a3b8", label: "2nd" },
  { rankIndex: 0, podiumH: 112, crown: "👑", accentColor: "#fbbf24", label: "1st" },
  { rankIndex: 2, podiumH: 56,  crown: "🥉", accentColor: "#f97316", label: "3rd" },
];

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLeaderboard().then(setEntries).finally(() => setLoading(false));
  }, []);

  const leader = entries[0];

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-10">

        {/* ── Header ── */}
        <div className="text-center mb-10">
          <div className="relative inline-block mb-5">
            <div className="text-6xl" style={{ animation: "float 3s ease-in-out infinite" }}>🏆</div>
            <span className="absolute -top-1 -right-4 text-xl" style={{ animation: "pulse 1.5s ease-in-out infinite" }}>✨</span>
            <span className="absolute -top-1 -left-4 text-xl" style={{ animation: "pulse 1.5s ease-in-out infinite", animationDelay: "0.7s" }}>✨</span>
          </div>
          <h1 className="text-4xl font-black font-display tracking-tight text-white mb-2">
            High Rollers
          </h1>
          <p className="text-gray-500 text-sm mb-3">Who&apos;s hoarding all the coins? 👀</p>
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
            style={{ background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.15)", color: "#34d399" }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse inline-block" />
            Live Rankings
          </div>
        </div>

        {/* ── Loading ── */}
        {loading && (
          <div className="card flex flex-col items-center justify-center py-24 gap-4">
            <div className="text-5xl" style={{ animation: "bounce 0.8s ease-in-out infinite" }}>🎲</div>
            <p className="text-gray-500 text-sm font-medium">Counting everyone&apos;s coins…</p>
          </div>
        )}

        {/* ── Empty ── */}
        {!loading && entries.length === 0 && (
          <div className="card text-center py-24">
            <div className="text-5xl mb-4">🏜️</div>
            <p className="text-white font-bold text-lg mb-1">Ghost town in here</p>
            <p className="text-gray-500 text-sm">Be the first high roller on the board!</p>
          </div>
        )}

        {/* ── Content ── */}
        {!loading && entries.length > 0 && (
          <>

            {/* ── Podium (top 3) ── */}
            {entries.length >= 3 && (
              <div className="mb-8 animate-fade-in">
                {/* Player cards above podium */}
                <div className="flex items-end justify-center gap-3 mb-0">
                  {PODIUM_SLOTS.map(({ rankIndex, podiumH, crown, accentColor, label }) => {
                    const entry = entries[rankIndex];
                    if (!entry) return null;
                    return (
                      <div key={rankIndex} className="flex flex-col items-center flex-1 max-w-[160px]">
                        {/* Info card */}
                        <div
                          className="w-full rounded-2xl px-3 py-3 text-center mb-2"
                          style={{
                            background: `${accentColor}10`,
                            border: `1px solid ${accentColor}28`,
                          }}
                        >
                          <div className="text-2xl mb-1">{crown}</div>
                          <div
                            className="text-xs font-bold truncate"
                            style={{ color: accentColor }}
                          >
                            {maskEmail(entry.email)}
                          </div>
                          <div className="flex items-center justify-center gap-0.5 mt-1.5">
                            <span className="text-xs">🪙</span>
                            <span
                              className="text-xs font-black tabular-nums"
                              style={{ color: accentColor }}
                            >
                              {formatCoins(entry.balance)}
                            </span>
                          </div>
                        </div>
                        {/* Podium block */}
                        <div
                          className="w-full rounded-t-xl flex items-center justify-center font-black text-sm"
                          style={{
                            height: podiumH,
                            background: `linear-gradient(180deg, ${accentColor}20 0%, ${accentColor}08 100%)`,
                            border: `1px solid ${accentColor}30`,
                            borderBottom: "none",
                            color: accentColor,
                          }}
                        >
                          {label}
                        </div>
                      </div>
                    );
                  })}
                </div>
                {/* Podium floor */}
                <div
                  className="h-2.5 rounded-b-xl"
                  style={{
                    background: "rgba(255,255,255,0.03)",
                    border: "1px solid rgba(255,255,255,0.07)",
                    borderTop: "none",
                  }}
                />
              </div>
            )}

            {/* ── Full list ── */}
            <div
              className="overflow-hidden rounded-2xl"
              style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(13,20,37,0.6)" }}
            >
              {/* Table header */}
              <div
                className="flex items-center px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-widest"
                style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}
              >
                <span className="w-10">Rank</span>
                <span className="flex-1 pl-12">Player</span>
                <span>Balance</span>
              </div>

              <div className="divide-y" style={{ borderColor: "rgba(255,255,255,0.04)" }}>
                {entries.map((entry) => {
                  const pct = leader ? Math.max(3, (entry.balance / leader.balance) * 100) : 0;
                  const { icon, color, label } = getRankFlair(entry.rank);

                  const topStyle = (
                    entry.rank === 1 ? { background: "rgba(251,191,36,0.055)" } :
                    entry.rank === 2 ? { background: "rgba(148,163,184,0.045)" } :
                    entry.rank === 3 ? { background: "rgba(249,115,22,0.045)" } :
                    {}
                  );
                  const medal =
                    entry.rank === 1 ? "🥇" :
                    entry.rank === 2 ? "🥈" :
                    entry.rank === 3 ? "🥉" : null;

                  return (
                    <div
                      key={entry.rank}
                      className="flex items-center gap-3 px-5 py-4 transition-all hover:bg-white/[0.02] group"
                      style={topStyle}
                    >
                      {/* Rank badge */}
                      <div className="w-10 text-center shrink-0">
                        {medal
                          ? <span className="text-xl">{medal}</span>
                          : (
                            <span
                              className="text-xs font-black tabular-nums"
                              style={{ color: entry.rank <= 10 ? "#6b7280" : "#374151" }}
                            >
                              #{entry.rank}
                            </span>
                          )
                        }
                      </div>

                      {/* Avatar */}
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
                        style={{
                          background: `${color}15`,
                          border: `1px solid ${color}28`,
                        }}
                      >
                        {icon}
                      </div>

                      {/* Name + bar + flair */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1.5">
                          <span className="text-sm font-semibold text-white truncate">
                            {maskEmail(entry.email)}
                          </span>
                          <span
                            className="hidden sm:inline text-xs px-2 py-0.5 rounded-full font-medium shrink-0"
                            style={{
                              background: `${color}15`,
                              color: `${color}cc`,
                              border: `1px solid ${color}20`,
                            }}
                          >
                            {label}
                          </span>
                        </div>
                        {/* Progress bar */}
                        <div
                          className="h-1.5 rounded-full overflow-hidden"
                          style={{ background: "rgba(255,255,255,0.05)" }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              background: entry.rank <= 3
                                ? `linear-gradient(90deg, ${color}, ${color}66)`
                                : `linear-gradient(90deg, #4b5563, #37415166)`,
                              transition: "width 0.8s ease",
                            }}
                          />
                        </div>
                      </div>

                      {/* Balance */}
                      <div className="shrink-0 text-right">
                        <div
                          className="flex items-center gap-1 font-black text-sm tabular-nums"
                          style={{ color: entry.rank <= 3 ? color : "#d1d5db" }}
                        >
                          <span className="text-xs">🪙</span>
                          {formatCoins(entry.balance)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Footer */}
              <div
                className="px-5 py-3 text-center text-xs text-gray-600"
                style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}
              >
                Rankings update in real-time · Play more to climb the board 🚀
              </div>
            </div>

          </>
        )}
      </main>
    </div>
  );
}
