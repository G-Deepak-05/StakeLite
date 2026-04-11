"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playDice } from "@/lib/api";
import { generateClientSeed, formatCoins } from "@/lib/utils";
import { BetResponse } from "@/types";

export default function DicePage() {
  const { user, updateBalance } = useAuth();
  const router = useRouter();

  const [betAmount, setBetAmount] = useState(10);
  const [target, setTarget] = useState(50);
  const [over, setOver] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BetResponse | null>(null);

  if (!user) { router.replace("/auth/login"); return null; }

  const winChance = over ? (100 - target) : target;
  const multiplier = ((1 - 0.01) / (winChance / 100)).toFixed(4);

  const handleBet = async () => {
    if (betAmount > user.balance) { toast.error("Insufficient balance"); return; }
    setLoading(true);
    setResult(null);
    try {
      const data: BetResponse = await playDice(betAmount, generateClientSeed(), target, over);
      setResult(data);
      updateBalance(data.newBalance);
      if (data.result === "win") toast.success(`You won ${formatCoins(data.payout)} coins!`);
      else toast.error("Better luck next time!");
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "Error placing bet");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">🎲 Dice</h1>

        <div className="card space-y-6">
          {/* Bet amount */}
          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input type="number" className="input" min={1} max={user.balance}
                value={betAmount} onChange={(e) => setBetAmount(Number(e.target.value))} />
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.min(betAmount * 2, user.balance))}>2×</button>
            </div>
          </div>

          {/* Target */}
          <div>
            <label className="label">
              Roll {over ? "Over" : "Under"} <span className="text-white font-bold">{target}</span>
            </label>
            <input type="range" min={2} max={98} value={target}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="w-full accent-green-500" />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>2</span><span>50</span><span>98</span>
            </div>
          </div>

          {/* Over / Under toggle */}
          <div className="flex gap-3">
            <button onClick={() => setOver(true)}
              className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${over ? "bg-brand-500 text-white" : "bg-surface-700 text-gray-400"}`}>
              Over
            </button>
            <button onClick={() => setOver(false)}
              className={`flex-1 py-2 rounded-lg font-semibold transition-colors ${!over ? "bg-brand-500 text-white" : "bg-surface-700 text-gray-400"}`}>
              Under
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 text-center text-sm">
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Win Chance</div>
              <div className="font-bold text-white">{winChance}%</div>
            </div>
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Multiplier</div>
              <div className="font-bold text-white">{multiplier}×</div>
            </div>
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Payout</div>
              <div className="font-bold text-brand-500">
                {formatCoins(betAmount * Number(multiplier))}
              </div>
            </div>
          </div>

          <button onClick={handleBet} disabled={loading || betAmount < 1} className="btn-primary w-full text-lg py-3">
            {loading ? "Rolling…" : "Roll Dice"}
          </button>
        </div>

        {/* Result */}
        {result && (
          <div className={`card mt-6 text-center ${result.result === "win" ? "border-brand-500" : "border-red-500"}`}>
            <div className="text-5xl font-black mb-2">{result.rolledValue.toFixed(2)}</div>
            <div className={`text-2xl font-bold mb-3 ${result.result === "win" ? "text-brand-500" : "text-red-400"}`}>
              {result.result === "win" ? `Won ${formatCoins(result.payout)} coins!` : "Lost"}
            </div>
            <details className="text-xs text-gray-500 text-left mt-4">
              <summary className="cursor-pointer text-gray-400">Provably Fair</summary>
              <div className="mt-2 space-y-1 font-mono break-all">
                <div>Server hash: {result.serverSeedHash}</div>
                <div>Client seed: {result.clientSeed}</div>
                <div>Nonce: {result.nonce}</div>
              </div>
            </details>
          </div>
        )}
      </main>
    </div>
  );
}
