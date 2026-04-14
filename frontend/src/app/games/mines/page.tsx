"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playMines } from "@/lib/api";
import { guestMines } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

export default function MinesPage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [mineCount, setMineCount] = useState(3);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BetResponse | null>(null);

  const safe = 25 - mineCount;
  const estimatedMult = (Math.pow(25 / safe, safe / 5) * 0.99).toFixed(2);

  const handleBet = async () => {
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }
    setLoading(true); setResult(null);
    try {
      const data: BetResponse = user
        ? await playMines(betAmount, generateClientSeed(), mineCount)
        : guestMines(betAmount, balance, mineCount);
      setResult(data);
      user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);
      if (data.result === "win") { toast.success(`Safe! Won ${formatCoins(data.payout)} coins 🎉`); SOUNDS.mines.win(); }
      else { toast.error("💥 Hit a mine!"); SOUNDS.mines.loss(); }
    } catch (err: unknown) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const mineSet = new Set(result?.minePositions ?? []);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">💣 Mines</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up to save progress →</Link>
          </div>
        )}

        <div className="card mb-6">
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: 25 }, (_, i) => {
              const isMine = mineSet.has(i);
              const isRevealed = result !== null;
              return (
                <div key={i}
                  className={`aspect-square rounded-xl flex items-center justify-center text-2xl font-bold transition-all duration-300
                    ${!isRevealed ? "bg-surface-700 hover:bg-surface-600 cursor-default" :
                      isMine ? "bg-red-600/30 border border-red-500" : "bg-brand-500/20 border border-brand-500/40"}`}>
                  {isRevealed ? (isMine ? "💣" : "💎") : "?"}
                </div>
              );
            })}
          </div>
          {result && (
            <p className="text-center text-sm mt-4 text-gray-400">
              {mineCount} mine{mineCount !== 1 ? "s" : ""} hidden · {result.minePositions?.length} revealed
            </p>
          )}
        </div>

        <div className="card space-y-5">
          <div>
            <label className="label">Mines on Grid: <span className="text-white font-bold">{mineCount}</span></label>
            <input type="range" min={1} max={24} value={mineCount}
              onChange={(e) => { setMineCount(Number(e.target.value)); setResult(null); }}
              className="w-full accent-green-500" />
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>1 (easy)</span><span>12</span><span>24 (extreme)</span>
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

          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            <div className="stat-box">
              <div className="text-gray-400">Mines</div>
              <div className="font-bold text-red-400">{mineCount}</div>
            </div>
            <div className="stat-box">
              <div className="text-gray-400">Multiplier</div>
              <div className="font-bold text-white">{estimatedMult}×</div>
            </div>
            <div className="stat-box">
              <div className="text-gray-400">Win</div>
              <div className="font-bold text-brand-400">{formatCoins(betAmount * Number(estimatedMult))}</div>
            </div>
          </div>

          <button onClick={handleBet} disabled={loading}
            className="btn-primary w-full text-lg py-3">
            {loading ? "Revealing…" : "Place Bet 💣"}
          </button>
        </div>

        {result && (
          <div className={`card mt-6 text-center ${result.result === "win" ? "game-result-win" : "game-result-lose"}`}>
            <div className={`text-3xl font-black mb-1 ${result.result === "win" ? "text-brand-400" : "text-red-400"}`}>
              {result.result === "win" ? `💎 Safe! +${formatCoins(result.payout)} coins` : "💥 Boom! Mine hit"}
            </div>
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
