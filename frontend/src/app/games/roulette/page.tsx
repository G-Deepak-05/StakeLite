"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playRoulette } from "@/lib/api";
import { guestRoulette } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

const ROULETTE_NUMBERS = Array.from({ length: 37 }, (_, i) => i);
const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);

function getColor(n: number) {
  if (n === 0) return "green";
  return RED.has(n) ? "red" : "black";
}

const COLOR_STYLE: Record<string, string> = {
  red:   "bg-red-600 text-white",
  black: "bg-surface-600 text-white",
  green: "bg-brand-500 text-white",
};

const PICKS = [
  { value: "red",   label: "Red",     mult: "2×",  style: "bg-red-600 hover:bg-red-700" },
  { value: "black", label: "Black",   mult: "2×",  style: "bg-surface-600 hover:bg-surface-500" },
  { value: "green", label: "Green 0", mult: "14×", style: "bg-brand-500 hover:bg-brand-600" },
];

export default function RoulettePage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [pick, setPick] = useState("red");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BetResponse | null>(null);
  const [spinning, setSpinning] = useState(false);

  const handleBet = async () => {
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }
    setLoading(true); setSpinning(true); setResult(null);
    try {
      const data: BetResponse = user
        ? await playRoulette(betAmount, generateClientSeed(), pick)
        : guestRoulette(betAmount, balance, pick);
      setTimeout(() => {
        setResult(data);
        user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);
        setSpinning(false);
        if (data.result === "win") { toast.success(`Won! ${data.rouletteOutcome?.toUpperCase()} ${data.rouletteNumber} 🎉`); SOUNDS.roulette.win(); }
        else { toast.error(`${data.rouletteOutcome?.toUpperCase()} ${data.rouletteNumber} — You lose`); SOUNDS.roulette.loss(); }
      }, 1200);
    } catch (err: unknown) {
      setSpinning(false);
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const wonColor = result ? getColor(result.rouletteNumber ?? 0) : null;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">🎡 Roulette</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up to save progress →</Link>
          </div>
        )}

        <div className="card mb-6 text-center py-10">
          <div className={`inline-flex items-center justify-center w-28 h-28 rounded-full text-4xl font-black mx-auto mb-4 transition-all duration-300
            ${spinning ? "animate-spin" : ""}
            ${wonColor ? COLOR_STYLE[wonColor] : "bg-surface-700"}`}>
            {spinning ? "🎡" : result ? result.rouletteNumber : "?"}
          </div>
          <p className="text-gray-400 text-sm">{spinning ? "Spinning…" : result ? `${result.rouletteOutcome?.toUpperCase()} · ${result.rouletteNumber}` : "Place your bet"}</p>
        </div>

        <div className="card mb-6">
          <div className="grid grid-cols-13 gap-0.5" style={{ gridTemplateColumns: "repeat(13, 1fr)" }}>
            {ROULETTE_NUMBERS.map((n) => (
              <div key={n} className={`text-xs text-center py-1 rounded font-bold
                ${result?.rouletteNumber === n ? "ring-2 ring-white scale-110" : ""}
                ${getColor(n) === "green" ? "bg-brand-600" : getColor(n) === "red" ? "bg-red-700" : "bg-surface-600"}`}>
                {n}
              </div>
            ))}
          </div>
        </div>

        <div className="card space-y-5">
          <div>
            <label className="label">Your Pick</label>
            <div className="grid grid-cols-3 gap-3">
              {PICKS.map((p) => (
                <button key={p.value} onClick={() => setPick(p.value)}
                  className={`${p.style} text-white rounded-xl py-4 flex flex-col items-center gap-1 transition-all
                    ${pick === p.value ? "ring-2 ring-white scale-105" : "opacity-70 hover:opacity-100"}`}>
                  <span className="font-bold">{p.label}</span>
                  <span className="text-xs opacity-80">{p.mult}</span>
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

          <div className="grid grid-cols-2 gap-4 text-center text-sm">
            <div className="stat-box">
              <div className="text-gray-400">Payout if win</div>
              <div className="font-bold text-brand-400">{formatCoins(betAmount * (pick === "green" ? 14 : 1.98))}</div>
            </div>
            <div className="stat-box">
              <div className="text-gray-400">Win chance</div>
              <div className="font-bold text-white">{pick === "green" ? "2.7%" : "48.6%"}</div>
            </div>
          </div>

          <button onClick={handleBet} disabled={loading || spinning}
            className="btn-primary w-full text-lg py-3">
            {spinning ? "Spinning…" : "Spin"}
          </button>
        </div>

        {result && !spinning && (
          <div className={`card mt-6 text-center ${result.result === "win" ? "game-result-win" : "game-result-lose"}`}>
            <div className={`text-3xl font-black mb-1 ${result.result === "win" ? "text-brand-400" : "text-red-400"}`}>
              {result.result === "win" ? `+${formatCoins(result.payout)} coins!` : `Lost ${formatCoins(betAmount)} coins`}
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
