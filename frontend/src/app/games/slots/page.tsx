"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playSlots } from "@/lib/api";
import { generateClientSeed, formatCoins } from "@/lib/utils";
import { BetResponse } from "@/types";

const SYMBOL_EMOJI: Record<string, string> = {
  seven:   "7️⃣",
  diamond: "💎",
  bar:     "🎰",
  cherry:  "🍒",
  lemon:   "🍋",
  grape:   "🍇",
};

const PAYOUTS: Record<string, number> = {
  seven: 50, diamond: 20, bar: 10, cherry: 5, lemon: 3, grape: 2,
};

export default function SlotsPage() {
  const { user, updateBalance } = useAuth();
  const router = useRouter();

  const [betAmount, setBetAmount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [reels, setReels] = useState(["🎰", "🎰", "🎰"]);
  const [result, setResult] = useState<BetResponse | null>(null);

  if (!user) { router.replace("/auth/login"); return null; }

  const handleSpin = async () => {
    if (betAmount > user.balance) { toast.error("Insufficient balance"); return; }
    setLoading(true); setSpinning(true); setResult(null);
    setReels(["❓", "❓", "❓"]);
    try {
      const data: BetResponse = await playSlots(betAmount, generateClientSeed());
      const emojis = (data.slotReels ?? []).map((s: string) => SYMBOL_EMOJI[s] ?? "❓");

      // Animate reels sequentially
      setTimeout(() => setReels([emojis[0], "❓", "❓"]), 400);
      setTimeout(() => setReels([emojis[0], emojis[1], "❓"]), 800);
      setTimeout(() => {
        setReels(emojis);
        setResult(data);
        updateBalance(data.newBalance);
        setSpinning(false);
        if (data.result === "win") toast.success(`JACKPOT! Won ${formatCoins(data.payout)} coins 🎉`);
        else toast.error("No match — spin again!");
      }, 1200);
    } catch (err: unknown) {
      setSpinning(false);
      setReels(["🎰", "🎰", "🎰"]);
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "Error");
    } finally {
      setLoading(false);
    }
  };

  const isWin = result?.result === "win";

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">🎰 Slots</h1>

        {/* Reel display */}
        <div className={`card mb-6 text-center py-8 transition-all ${isWin && !spinning ? "win-pulse game-result-win" : ""}`}>
          <div className="flex justify-center gap-4 mb-4">
            {reels.map((r, i) => (
              <div key={i} className={`w-20 h-20 bg-surface-700 rounded-xl flex items-center justify-center text-4xl
                border-2 ${spinning ? "border-yellow-500/50 animate-bounce" : isWin ? "border-brand-500" : "border-surface-600"}`}
                style={{ animationDelay: `${i * 100}ms` }}>
                {r}
              </div>
            ))}
          </div>
          {!spinning && result && (
            <div className={`font-bold text-lg ${isWin ? "text-brand-400" : "text-gray-500"}`}>
              {isWin ? `${result.multiplier}× — ${formatCoins(result.payout)} coins!` : "No match"}
            </div>
          )}
          {!result && !spinning && (
            <p className="text-gray-500 text-sm">Match 3 to win</p>
          )}
        </div>

        {/* Paytable */}
        <div className="card mb-6">
          <p className="text-sm font-semibold text-gray-400 mb-3">Paytable (3 of a kind)</p>
          <div className="grid grid-cols-3 gap-2">
            {Object.entries(PAYOUTS).map(([sym, mult]) => (
              <div key={sym} className="flex items-center gap-2 bg-surface-700 rounded-lg p-2 text-sm">
                <span className="text-xl">{SYMBOL_EMOJI[sym]}</span>
                <span className="font-bold text-brand-400">{mult}×</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card space-y-5">
          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input type="number" className="input" min={1} max={user.balance}
                value={betAmount} onChange={(e) => setBetAmount(Number(e.target.value))} />
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.min(betAmount * 2, user.balance))}>2×</button>
            </div>
          </div>

          <div className="stat-box text-sm">
            <span className="text-gray-400">Max win: </span>
            <span className="font-bold text-brand-400">{formatCoins(betAmount * 50)}</span>
            <span className="text-gray-500"> (three 7️⃣)</span>
          </div>

          <button onClick={handleSpin} disabled={loading || spinning}
            className="btn-primary w-full text-lg py-3">
            {spinning ? "Spinning…" : "Spin 🎰"}
          </button>
        </div>

        {result && !spinning && (
          <details className="mt-4 text-xs text-gray-500 card">
            <summary className="cursor-pointer text-gray-400">Provably Fair</summary>
            <div className="mt-2 space-y-1 font-mono break-all">
              <div>Server hash: {result.serverSeedHash}</div>
              <div>Client seed: {result.clientSeed}</div>
              <div>Nonce: {result.nonce}</div>
            </div>
          </details>
        )}
      </main>
    </div>
  );
}
