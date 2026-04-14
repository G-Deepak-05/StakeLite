"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playHiLo } from "@/lib/api";
import { guestHiLo } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

const CARD_LABELS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = ["♠", "♥", "♦", "♣"];
const RED_SUITS = new Set(["♥", "♦"]);

// Probability of guessing correctly given current card value
function getProb(card: number, guess: "higher" | "lower") {
  const winning = guess === "higher" ? 13 - card : card - 1;
  return winning / 13;
}
function getMult(card: number, guess: "higher" | "lower") {
  const prob = getProb(card, guess);
  if (prob <= 0) return 0;
  return Math.round((0.99 / prob) * 100) / 100;
}

function randomCard() {
  return Math.floor(Math.random() * 13) + 1;
}
function randomSuit() {
  return SUITS[Math.floor(Math.random() * 4)];
}

type GameState = "waiting" | "revealing" | "done";

function PlayingCard({
  value, suit, flipped, back,
}: { value: number; suit: string; flipped?: boolean; back?: boolean }) {
  const isRed = RED_SUITS.has(suit);
  const label = CARD_LABELS[value];

  if (back) {
    return (
      <div className="w-28 h-40 rounded-2xl flex items-center justify-center select-none"
        style={{
          background: "linear-gradient(135deg, #1e3a5f 0%, #0d1e35 100%)",
          border: "2px solid rgba(255,255,255,0.1)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.6)",
        }}>
        <div className="text-3xl opacity-30">🂠</div>
      </div>
    );
  }

  return (
    <div
      className={`w-28 h-40 rounded-2xl flex flex-col justify-between p-3 select-none transition-all duration-300 ${flipped ? "scale-105" : ""}`}
      style={{
        background: "linear-gradient(145deg, #1c2336 0%, #0f1625 100%)",
        border: `2px solid ${isRed ? "rgba(248,113,113,0.4)" : "rgba(148,163,184,0.25)"}`,
        boxShadow: flipped
          ? `0 0 24px ${isRed ? "rgba(248,113,113,0.3)" : "rgba(148,163,184,0.2)"}, 0 8px 32px rgba(0,0,0,0.6)`
          : "0 8px 32px rgba(0,0,0,0.6)",
        color: isRed ? "#f87171" : "#e2e8f0",
      }}
    >
      <div className="text-xl font-black leading-none">{label}</div>
      <div className="text-4xl text-center leading-none">{suit}</div>
      <div className="text-xl font-black leading-none self-end rotate-180">{label}</div>
    </div>
  );
}

export default function HiLoPage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [gameState, setGameState] = useState<GameState>("waiting");
  const [currentCard, setCurrentCard] = useState(randomCard());
  const [currentSuit, setCurrentSuit] = useState(randomSuit());
  const [nextCard, setNextCard] = useState<number | null>(null);
  const [nextSuit] = useState(randomSuit());
  const [result, setResult] = useState<BetResponse | null>(null);
  const [loading, setLoading] = useState(false);

  // Reveal animation flag
  const [revealed, setRevealed] = useState(false);

  const canGuessHigher = currentCard < 13;
  const canGuessLower = currentCard > 1;

  const handleBet = async (guess: "higher" | "lower") => {
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }
    if (guess === "higher" && !canGuessHigher) { toast.error("Card is already highest"); return; }
    if (guess === "lower" && !canGuessLower) { toast.error("Card is already lowest"); return; }

    setLoading(true);
    setResult(null);
    setRevealed(false);
    setGameState("revealing");

    try {
      const data: BetResponse = user
        ? await playHiLo(betAmount, generateClientSeed(), currentCard, guess)
        : guestHiLo(betAmount, balance, currentCard, guess);
      setResult(data);
      user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);

      setNextCard(data.hiloNextCard ?? randomCard());
      setTimeout(() => setRevealed(true), 150);
      setGameState("done");

      if (data.result === "win") { toast.success(`Correct! Won ${formatCoins(data.payout)}!`); SOUNDS.hilo.win(); }
      else { toast.error(`Wrong guess — Lost`); SOUNDS.hilo.loss(); }
    } catch (err: unknown) {
      toast.error(extractApiError(err));
      setGameState("waiting");
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    if (nextCard) {
      setCurrentCard(nextCard);
      setCurrentSuit(randomSuit());
    } else {
      setCurrentCard(randomCard());
      setCurrentSuit(randomSuit());
    }
    setNextCard(null);
    setRevealed(false);
    setResult(null);
    setGameState("waiting");
  };

  const higherMult = getMult(currentCard, "higher");
  const lowerMult = getMult(currentCard, "lower");
  const higherProb = Math.round(getProb(currentCard, "higher") * 100);
  const lowerProb = Math.round(getProb(currentCard, "lower") * 100);

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">🃏 HiLo</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up →</Link>
          </div>
        )}

        {/* Card display */}
        <div className="card mb-6 py-10 flex items-center justify-center gap-8">
          {/* Current card */}
          <div className="flex flex-col items-center gap-2">
            <div className="text-xs text-gray-500 mb-1">Current</div>
            <PlayingCard value={currentCard} suit={currentSuit} />
          </div>

          {/* Arrow */}
          <div className="text-3xl font-black text-gray-600">→</div>

          {/* Next card (hidden or revealed) */}
          <div className="flex flex-col items-center gap-2">
            <div className="text-xs text-gray-500 mb-1">Next</div>
            {gameState === "done" && nextCard && revealed
              ? <PlayingCard value={nextCard} suit={nextSuit} flipped />
              : <PlayingCard value={0} suit="" back />
            }
          </div>
        </div>

        <div className="card space-y-5">
          {/* Bet amount */}
          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input type="number" className="input" min={1} max={balance}
                value={betAmount} onChange={e => setBetAmount(Number(e.target.value))}
                disabled={gameState !== "waiting"} />
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}>2×</button>
            </div>
          </div>

          {/* Higher / Lower buttons */}
          {gameState === "waiting" && (
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleBet("higher")}
                disabled={loading || !canGuessHigher}
                className="rounded-xl py-4 text-center font-bold transition-all disabled:opacity-30"
                style={{
                  background: "rgba(16,185,129,0.1)",
                  border: "1.5px solid rgba(16,185,129,0.3)",
                  color: "#10b981",
                }}
              >
                <div className="text-2xl mb-1">▲</div>
                <div className="text-sm">Higher</div>
                <div className="text-xs text-gray-400 mt-1">{higherMult}× · {higherProb}% chance</div>
              </button>
              <button
                onClick={() => handleBet("lower")}
                disabled={loading || !canGuessLower}
                className="rounded-xl py-4 text-center font-bold transition-all disabled:opacity-30"
                style={{
                  background: "rgba(239,68,68,0.1)",
                  border: "1.5px solid rgba(239,68,68,0.3)",
                  color: "#ef4444",
                }}
              >
                <div className="text-2xl mb-1">▼</div>
                <div className="text-sm">Lower</div>
                <div className="text-xs text-gray-400 mt-1">{lowerMult}× · {lowerProb}% chance</div>
              </button>
            </div>
          )}

          {gameState === "revealing" && (
            <div className="text-center text-gray-400 py-4">Revealing…</div>
          )}

          {gameState === "done" && (
            <>
              <div className={`text-center rounded-xl py-4 font-bold text-lg ${result?.result === "win" ? "text-brand-500" : "text-red-400"}`}
                style={{
                  background: result?.result === "win" ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)",
                  border: `1px solid ${result?.result === "win" ? "rgba(16,185,129,0.2)" : "rgba(239,68,68,0.2)"}`,
                }}>
                {result?.result === "win"
                  ? `Won ${formatCoins(result.payout)} coins!`
                  : "Wrong — keep going!"}
              </div>
              <button onClick={handleNext} className="btn-primary w-full py-3">
                Next Card →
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
