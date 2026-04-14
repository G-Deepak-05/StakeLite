"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playKeno } from "@/lib/api";
import { guestKeno } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

const TOTAL = 20;
const PICK_COUNT = 5;

// Payouts indexed by number of matches
const MATCH_PAYOUTS = [0, 0, 1.5, 5, 40, 500];

const MATCH_LABELS = ["0/5", "1/5", "2/5", "3/5", "4/5", "5/5"];
const MATCH_COLORS = [
  "text-gray-600", "text-gray-500", "text-yellow-400",
  "text-brand-500", "text-blue-400", "text-purple-400",
];

type GameState = "picking" | "drawing" | "done";

export default function KenoPage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [drawn, setDrawn] = useState<Set<number>>(new Set());
  const [matches, setMatches] = useState<number>(0);
  const [gameState, setGameState] = useState<GameState>("picking");
  const [result, setResult] = useState<BetResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const toggleNumber = (n: number) => {
    if (gameState !== "picking") return;
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(n)) { next.delete(n); return next; }
      if (next.size >= PICK_COUNT) { toast.error(`Pick exactly ${PICK_COUNT} numbers`); return prev; }
      next.add(n);
      return next;
    });
  };

  const handleDraw = async () => {
    if (selected.size !== PICK_COUNT) { toast.error(`Pick exactly ${PICK_COUNT} numbers`); return; }
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }
    setLoading(true);
    setDrawn(new Set());
    setResult(null);
    setGameState("drawing");

    try {
      const data: BetResponse = user
        ? await playKeno(betAmount, generateClientSeed(), Array.from(selected))
        : guestKeno(betAmount, balance, Array.from(selected));
      setResult(data);
      user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);

      const drawnNums = new Set<number>(data.kenoDrawn ?? []);
      const matchCount = data.kenoMatches ?? 0;
      setDrawn(drawnNums);
      setMatches(matchCount);
      setGameState("done");

      if (matchCount >= 2) { toast.success(`${matchCount} matches! Won ${formatCoins(data.payout)}!`); SOUNDS.keno.win(); }
      else { toast.error(`${matchCount} match${matchCount === 1 ? "" : "es"} — Try again!`); SOUNDS.keno.loss(); }
    } catch (err: unknown) {
      toast.error(extractApiError(err));
      setGameState("picking");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSelected(new Set());
    setDrawn(new Set());
    setResult(null);
    setGameState("picking");
  };

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">🔢 Keno</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up →</Link>
          </div>
        )}

        {/* Number grid */}
        <div className="card mb-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm text-gray-400">
              Pick <span className="text-white font-bold">{PICK_COUNT}</span> numbers
              {gameState === "picking" && selected.size > 0 && (
                <span className="text-gray-500"> · {selected.size}/{PICK_COUNT} selected</span>
              )}
            </span>
            {gameState === "done" && (
              <span className={`text-sm font-bold ${MATCH_COLORS[matches]}`}>
                {matches} match{matches !== 1 ? "es" : ""}
              </span>
            )}
          </div>

          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: TOTAL }, (_, i) => i + 1).map(n => {
              const isSelected = selected.has(n);
              const isDrawn = drawn.has(n);
              const isMatch = isSelected && isDrawn;
              const isMiss = isSelected && !isDrawn && gameState === "done";
              const isHit = isDrawn && !isSelected && gameState === "done";

              return (
                <button
                  key={n}
                  onClick={() => toggleNumber(n)}
                  disabled={gameState !== "picking"}
                  className="aspect-square rounded-xl text-sm font-bold transition-all duration-200 select-none"
                  style={{
                    background: isMatch
                      ? "rgba(16,185,129,0.25)"
                      : isHit
                        ? "rgba(59,130,246,0.15)"
                        : isMiss
                          ? "rgba(239,68,68,0.15)"
                          : isSelected
                            ? "rgba(16,185,129,0.15)"
                            : "rgba(255,255,255,0.05)",
                    border: isMatch
                      ? "2px solid #10b981"
                      : isHit
                        ? "2px solid rgba(59,130,246,0.5)"
                        : isMiss
                          ? "2px solid rgba(239,68,68,0.4)"
                          : isSelected
                            ? "2px solid rgba(16,185,129,0.5)"
                            : "1.5px solid rgba(255,255,255,0.07)",
                    color: isMatch ? "#10b981" : isHit ? "#60a5fa" : isMiss ? "#f87171" : isSelected ? "#6ee7b7" : "#94a3b8",
                    transform: isMatch ? "scale(1.05)" : "scale(1)",
                    boxShadow: isMatch ? "0 0 12px rgba(16,185,129,0.35)" : "none",
                  }}
                >
                  {n}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          {gameState === "done" && (
            <div className="flex gap-4 mt-4 text-xs text-gray-500">
              <span><span className="inline-block w-2.5 h-2.5 rounded bg-brand-500 mr-1" />Match</span>
              <span><span className="inline-block w-2.5 h-2.5 rounded bg-blue-500 mr-1 opacity-50" />Drawn</span>
              <span><span className="inline-block w-2.5 h-2.5 rounded bg-red-500 mr-1 opacity-50" />Missed</span>
            </div>
          )}
        </div>

        <div className="card space-y-5">
          {/* Bet amount */}
          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input type="number" className="input" min={1} max={balance}
                value={betAmount} onChange={e => setBetAmount(Number(e.target.value))}
                disabled={gameState !== "picking"} />
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}>2×</button>
            </div>
          </div>

          {/* Payout table */}
          <div>
            <div className="text-xs text-gray-500 mb-2 font-medium">Payout Table</div>
            <div className="grid grid-cols-3 gap-1.5">
              {MATCH_LABELS.slice(2).map((label, i) => {
                const idx = i + 2;
                return (
                  <div key={idx}
                    className="rounded-lg px-2 py-1.5 text-center text-xs"
                    style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    <div className="text-gray-500">{label}</div>
                    <div className={`font-bold mt-0.5 ${MATCH_COLORS[idx]}`}>{MATCH_PAYOUTS[idx]}×</div>
                  </div>
                );
              })}
            </div>
          </div>

          {gameState === "picking" && (
            <button onClick={handleDraw}
              disabled={loading || selected.size !== PICK_COUNT || betAmount < 1}
              className="btn-primary w-full text-lg py-3">
              {loading ? "Drawing…" : `Draw (${selected.size}/${PICK_COUNT} picked)`}
            </button>
          )}

          {gameState === "drawing" && (
            <div className="text-center text-gray-400 py-3">Drawing numbers…</div>
          )}

          {gameState === "done" && (
            <>
              <div className={`text-center rounded-xl py-4 font-bold text-lg ${result?.result === "win" ? "text-brand-500" : "text-red-400"}`}
                style={{
                  background: result?.result === "win" ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                  border: `1px solid ${result?.result === "win" ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)"}`,
                }}>
                {result?.result === "win"
                  ? `${matches} matches — Won ${formatCoins(result!.payout)} coins!`
                  : `${matches} match${matches !== 1 ? "es" : ""} — No payout`}
              </div>
              <button onClick={handleReset} className="btn-primary w-full py-3">
                Play Again
              </button>
            </>
          )}
        </div>

        {result && gameState === "done" && result.serverSeedHash !== "guest-mode" && (
          <div className="card mt-4">
            <details className="text-xs text-gray-500 text-left">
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
