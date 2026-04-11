"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playCrash } from "@/lib/api";
import { generateClientSeed, formatCoins } from "@/lib/utils";
import { BetResponse } from "@/types";

type GameState = "waiting" | "running" | "crashed";

export default function CrashPage() {
  const { user, updateBalance } = useAuth();
  const router = useRouter();

  const [betAmount, setBetAmount] = useState(10);
  const [cashOutAt, setCashOutAt] = useState(2.0);
  const [gameState, setGameState] = useState<GameState>("waiting");
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState<number | null>(null);
  const [result, setResult] = useState<BetResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);

  if (!user) { router.replace("/auth/login"); return null; }

  const handleBet = async () => {
    if (betAmount > user.balance) { toast.error("Insufficient balance"); return; }
    setLoading(true);
    setResult(null);
    setCrashPoint(null);
    setMultiplier(1.0);

    try {
      const data: BetResponse = await playCrash(betAmount, generateClientSeed(), cashOutAt);
      setResult(data);
      updateBalance(data.newBalance);

      // Animate the multiplier climbing
      setGameState("running");
      startTimeRef.current = Date.now();
      const targetCrash = data.rolledValue; // actual crash point from server

      intervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const current = Math.pow(Math.E, elapsed * 0.4);

        if (current >= targetCrash) {
          setMultiplier(targetCrash);
          setGameState("crashed");
          setCrashPoint(targetCrash);
          clearInterval(intervalRef.current!);

          if (data.result === "win") toast.success(`Cashed out at ${cashOutAt}× — Won ${formatCoins(data.payout)}!`);
          else toast.error(`Crashed at ${targetCrash.toFixed(2)}×`);
        } else {
          setMultiplier(parseFloat(current.toFixed(2)));
        }
      }, 50);

    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error || "Error placing bet");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  const multiplierColor = gameState === "crashed"
    ? "text-red-400"
    : multiplier >= cashOutAt
    ? "text-brand-500"
    : "text-white";

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">📈 Crash</h1>

        {/* Multiplier display */}
        <div className="card mb-6 text-center py-12">
          <div className={`text-7xl font-black transition-colors ${multiplierColor}`}>
            {multiplier.toFixed(2)}×
          </div>
          <div className="mt-3 text-sm text-gray-500">
            {gameState === "waiting" && "Place your bet to start"}
            {gameState === "running" && `Auto cash-out at ${cashOutAt}×`}
            {gameState === "crashed" && `Crashed at ${crashPoint?.toFixed(2)}×`}
          </div>
        </div>

        <div className="card space-y-5">
          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input type="number" className="input" min={1} max={user.balance}
                value={betAmount} onChange={(e) => setBetAmount(Number(e.target.value))}
                disabled={gameState === "running"} />
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.min(betAmount * 2, user.balance))}>2×</button>
            </div>
          </div>

          <div>
            <label className="label">Auto Cash-Out At</label>
            <div className="flex gap-2 items-center">
              <input type="number" className="input" min={1.01} max={100} step={0.1}
                value={cashOutAt} onChange={(e) => setCashOutAt(Number(e.target.value))}
                disabled={gameState === "running"} />
              <span className="text-gray-400">×</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-center text-sm">
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Payout if hits</div>
              <div className="font-bold text-brand-500">{formatCoins(betAmount * cashOutAt)}</div>
            </div>
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Status</div>
              <div className={`font-bold capitalize ${gameState === "crashed" ? "text-red-400" : gameState === "running" ? "text-yellow-400" : "text-gray-300"}`}>
                {gameState}
              </div>
            </div>
          </div>

          <button onClick={handleBet} disabled={loading || gameState === "running" || betAmount < 1}
            className="btn-primary w-full text-lg py-3">
            {loading ? "Placing bet…" : gameState === "running" ? "Game in progress…" : "Place Bet"}
          </button>
        </div>

        {result && gameState === "crashed" && (
          <div className={`card mt-6 text-center ${result.result === "win" ? "border-brand-500" : "border-red-500"}`}>
            <div className={`text-2xl font-black mb-1 ${result.result === "win" ? "text-brand-500" : "text-red-400"}`}>
              {result.result === "win"
                ? `Cashed out! Won ${formatCoins(result.payout)} coins`
                : `Crashed at ${crashPoint?.toFixed(2)}× — Lost`}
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
