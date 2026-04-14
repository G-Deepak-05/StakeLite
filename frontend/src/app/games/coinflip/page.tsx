"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playCoinFlip } from "@/lib/api";
import { guestCoinFlip } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

export default function CoinFlipPage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BetResponse | null>(null);
  const [flipping, setFlipping] = useState(false);

  const handleBet = async () => {
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }
    setLoading(true);
    setFlipping(true);
    setResult(null);
    try {
      const data: BetResponse = user
        ? await playCoinFlip(betAmount, generateClientSeed())
        : guestCoinFlip(betAmount, balance);
      setTimeout(() => {
        setResult(data);
        user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);
        setFlipping(false);
        if (data.result === "win") { toast.success(`You won ${formatCoins(data.payout)} coins!`); SOUNDS.coinflip.win(); }
        else { toast.error("Better luck next time!"); SOUNDS.coinflip.loss(); }
      }, 800);
    } catch (err: unknown) {
      setFlipping(false);
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">🪙 Coin Flip</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up to save progress →</Link>
          </div>
        )}

        <div className="card space-y-6">
          <div className="flex justify-center">
            <div className={`text-8xl transition-all duration-700 ${flipping ? "animate-spin" : ""}`}>
              {result ? (result.result === "win" ? "🟡" : "⚫") : "🪙"}
            </div>
          </div>

          <div className="text-center text-gray-400 text-sm">50/50 chance · 1.98× payout · Heads wins</div>

          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input type="number" className="input" min={1} max={balance}
                value={betAmount} onChange={(e) => setBetAmount(Number(e.target.value))} />
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}>2×</button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center text-sm">
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Payout</div>
              <div className="font-bold text-brand-500">{formatCoins(betAmount * 1.98)}</div>
            </div>
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Win Chance</div>
              <div className="font-bold text-white">50%</div>
            </div>
          </div>

          <button onClick={handleBet} disabled={loading || flipping || betAmount < 1}
            className="btn-primary w-full text-lg py-3">
            {loading || flipping ? "Flipping…" : "Flip Coin"}
          </button>
        </div>

        {result && !flipping && (
          <div className={`card mt-6 text-center ${result.result === "win" ? "border-brand-500" : "border-red-500"}`}>
            <div className={`text-3xl font-black mb-2 ${result.result === "win" ? "text-brand-500" : "text-red-400"}`}>
              {result.result === "win" ? `Won ${formatCoins(result.payout)} coins!` : "Lost — Try again!"}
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
