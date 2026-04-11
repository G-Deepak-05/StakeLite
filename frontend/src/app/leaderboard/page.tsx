"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";
import { getLeaderboard } from "@/lib/api";
import { formatCoins } from "@/lib/utils";
import { LeaderboardEntry } from "@/types";

export default function LeaderboardPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLeaderboard().then(setEntries).finally(() => setLoading(false));
  }, []);

  const medalColors: Record<number, string> = {
    1: "text-yellow-400",
    2: "text-gray-400",
    3: "text-amber-600",
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">🏆 Leaderboard</h1>

        <div className="card">
          {loading ? (
            <p className="text-gray-500 text-center py-8">Loading…</p>
          ) : entries.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No players yet. Be the first!</p>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <div key={entry.rank} className="flex items-center justify-between p-3 rounded-lg bg-surface-700">
                  <div className="flex items-center gap-3">
                    <span className={`font-black text-lg w-8 text-center ${medalColors[entry.rank] ?? "text-gray-600"}`}>
                      {entry.rank <= 3 ? ["🥇", "🥈", "🥉"][entry.rank - 1] : `#${entry.rank}`}
                    </span>
                    <span className="font-medium text-gray-200">{entry.email}</span>
                  </div>
                  <span className="font-bold text-brand-500">🪙 {formatCoins(entry.balance)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
