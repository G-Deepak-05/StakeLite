"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playPlinko } from "@/lib/api";
import { guestPlinko } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

const MULTIPLIERS: Record<string, number[]> = {
  low:    [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
  medium: [13,  3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13 ],
  high:   [29,  4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29 ],
};

const RISKS = ["low", "medium", "high"] as const;

function slotColor(mult: number): string {
  if (mult >= 10) return "bg-brand-500 text-white";
  if (mult >= 3)  return "bg-yellow-500 text-black";
  if (mult >= 1)  return "bg-blue-500 text-white";
  return "bg-red-600 text-white";
}

export default function PlinkoPage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [risk, setRisk] = useState<"low" | "medium" | "high">("low");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BetResponse | null>(null);
  const [animPath, setAnimPath] = useState<string[]>([]);

  const mults = MULTIPLIERS[risk];

  const handleBet = async () => {
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }
    setLoading(true); setResult(null); setAnimPath([]);
    try {
      const data: BetResponse = user
        ? await playPlinko(betAmount, generateClientSeed(), risk)
        : guestPlinko(betAmount, balance, risk);

      const path = data.plinkoPath ?? [];
      path.forEach((_, i) => {
        setTimeout(() => setAnimPath(path.slice(0, i + 1)), i * 150);
      });

      setTimeout(() => {
        setAnimPath([]);          // ← unblock the button
        setResult(data);
        user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);
        if (data.result === "win") { toast.success(`${data.multiplier}× — Won ${formatCoins(data.payout)}!`); SOUNDS.plinko.win(); }
        else { toast.error(`${data.multiplier}× — Lost ${formatCoins(betAmount)}`); SOUNDS.plinko.loss(); }
      }, path.length * 150 + 200);
    } catch (err: unknown) {
      setAnimPath([]);
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const currentSlot = animPath.filter(p => p === "R").length;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">🎯 Plinko</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up to save progress →</Link>
          </div>
        )}

        <div className="card mb-6">
          <div className="space-y-2 mb-4">
            {Array.from({ length: 8 }, (_, row) => (
              <div key={row} className="flex justify-center gap-3">
                {Array.from({ length: row + 2 }, (_, col) => {
                  const isActive = animPath.length === row + 1 &&
                    animPath.filter(p => p === "R").length === col;
                  return (
                    <div key={col}
                      className={`w-3 h-3 rounded-full transition-all duration-150
                        ${isActive ? "bg-brand-400 scale-150 glow-green" : "bg-surface-500"}`} />
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex gap-1 mt-2">
            {mults.map((m, i) => (
              <div key={i}
                className={`flex-1 text-center text-xs font-bold py-2 rounded-lg transition-all duration-300
                  ${slotColor(m)}
                  ${result && result.plinkoSlot === i ? "scale-110 ring-2 ring-white" : "opacity-80"}`}>
                {m}×
              </div>
            ))}
          </div>

          {animPath.length > 0 && !result && (
            <p className="text-center text-xs text-gray-500 mt-3">
              Ball: slot {currentSlot + 1} of 9 ({animPath.join("")})
            </p>
          )}
        </div>

        <div className="card space-y-5">
          <div>
            <label className="label">Risk</label>
            <div className="flex gap-2">
              {RISKS.map((r) => (
                <button key={r} onClick={() => { setRisk(r); setResult(null); setAnimPath([]); }}
                  className={`flex-1 py-2 rounded-lg font-semibold capitalize transition-colors text-sm
                    ${risk === r ? "bg-brand-500 text-white" : "bg-surface-700 text-gray-400 hover:bg-surface-600"}`}>
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input type="number" className="input" min={1} max={balance}
                value={betAmount} onChange={(e) => setBetAmount(Number(e.target.value))} />
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}>2×</button>
            </div>
          </div>

          <div className="stat-box text-sm text-center">
            <span className="text-gray-400">Max payout: </span>
            <span className="font-bold text-brand-400">{formatCoins(betAmount * mults[0])}</span>
            <span className="text-gray-500"> ({mults[0]}× on edges)</span>
          </div>

          <button onClick={handleBet} disabled={loading || animPath.length > 0}
            className="btn-primary w-full text-lg py-3">
            {loading || animPath.length > 0 ? "Dropping…" : "Drop Ball 🎯"}
          </button>
        </div>

        {result && (
          <div className={`card mt-6 text-center ${result.result === "win" ? "game-result-win" : "game-result-lose"}`}>
            <div className={`text-3xl font-black mb-1 ${result.result === "win" ? "text-brand-400" : "text-red-400"}`}>
              {result.multiplier}× — {result.result === "win" ? `+${formatCoins(result.payout)}` : `-${formatCoins(betAmount)}`} coins
            </div>
            <p className="text-xs text-gray-500">Path: {result.plinkoPath?.join("") ?? ""} → Slot {(result.plinkoSlot ?? 0) + 1}</p>
            {result.serverSeedHash !== "guest-mode" && (
              <details className="text-xs text-gray-500 text-left mt-4">
                <summary className="cursor-pointer text-gray-400">Provably Fair</summary>
                <div className="mt-2 space-y-1 font-mono break-all">
                  <div>Server hash: {result.serverSeedHash}</div>
                  <div>Client seed: {result.clientSeed}</div>
                  <div>Nonce: {result.nonce}</div>
                </div>
              </details>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
