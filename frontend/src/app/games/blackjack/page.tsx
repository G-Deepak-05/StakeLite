"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playBlackjack } from "@/lib/api";
import { guestBlackjack } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

// ── Card helpers ──────────────────────────────────────────────────────────────

const CARD_LABELS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = ["♠", "♥", "♦", "♣"];
const RED_SUITS = new Set(["♥", "♦"]);

function randomSuit() {
  return SUITS[Math.floor(Math.random() * 4)];
}

function bjHandValue(cards: number[]): number {
  let total = 0, aces = 0;
  for (const c of cards) {
    if (c === 1) { aces++; total += 11; }
    else if (c >= 11) total += 10;
    else total += c;
  }
  while (total > 21 && aces > 0) { total -= 10; aces--; }
  return total;
}

// ── Card component ────────────────────────────────────────────────────────────

function PlayingCard({ value, suit, hidden }: { value: number; suit: string; hidden?: boolean }) {
  if (hidden) {
    return (
      <div
        className="w-14 h-20 sm:w-16 sm:h-24 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{
          background: "linear-gradient(135deg, #1e3a5f 0%, #0d1e35 100%)",
          border: "2px solid rgba(255,255,255,0.1)",
          boxShadow: "0 4px 16px rgba(0,0,0,0.5)",
        }}
      >
        <span className="text-2xl opacity-25">🂠</span>
      </div>
    );
  }

  const label = CARD_LABELS[value] ?? "?";
  const isRed = RED_SUITS.has(suit);

  return (
    <div
      className="w-14 h-20 sm:w-16 sm:h-24 rounded-xl flex flex-col justify-between p-2 flex-shrink-0 transition-all duration-300"
      style={{
        background: "linear-gradient(145deg, #1c2336 0%, #0f1625 100%)",
        border: `2px solid ${isRed ? "rgba(248,113,113,0.45)" : "rgba(148,163,184,0.3)"}`,
        boxShadow: `0 4px 16px rgba(0,0,0,0.5), 0 0 12px ${isRed ? "rgba(248,113,113,0.1)" : "rgba(148,163,184,0.05)"}`,
        color: isRed ? "#f87171" : "#e2e8f0",
      }}
    >
      <div className="text-sm font-black leading-none">{label}</div>
      <div className="text-2xl text-center leading-none">{suit}</div>
      <div className="text-sm font-black leading-none self-end rotate-180">{label}</div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

type Phase = "idle" | "animating" | "done";

interface DisplayCard { value: number; suit: string; hidden?: boolean }

export default function BlackjackPage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<BetResponse | null>(null);
  const [playerCards, setPlayerCards] = useState<DisplayCard[]>([]);
  const [dealerCards, setDealerCards] = useState<DisplayCard[]>([]);
  const [playerValue, setPlayerValue] = useState(0);
  const [dealerValue, setDealerValue] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  const handleDeal = async () => {
    if (betAmount < 1) { toast.error("Minimum bet is 1"); return; }
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }

    setLoading(true);
    setPhase("animating");
    setPlayerCards([]);
    setDealerCards([]);
    setPlayerValue(0);
    setDealerValue(null);
    setStatusMsg("Shuffling…");
    setResult(null);

    try {
      const data: BetResponse = user
        ? await playBlackjack(betAmount, generateClientSeed())
        : guestBlackjack(betAmount, balance);

      setResult(data);

      // cards layout: [p0, p1, d0, d1(hole), hit0, hit1, hit2, dhit0, dhit1, dhit2]
      const rawCards = data.blackjackCards ?? [];
      const suits = rawCards.map(() => randomSuit());

      // ── Deal initial 4 cards ──
      await sleep(300);
      setStatusMsg("Dealing…");

      setPlayerCards([{ value: rawCards[0], suit: suits[0] }]);
      setPlayerValue(bjHandValue([rawCards[0]]));
      await sleep(350);

      setDealerCards([{ value: rawCards[2], suit: suits[2] }]);
      await sleep(350);

      setPlayerCards([
        { value: rawCards[0], suit: suits[0] },
        { value: rawCards[1], suit: suits[1] },
      ]);
      setPlayerValue(bjHandValue([rawCards[0], rawCards[1]]));
      await sleep(350);

      setDealerCards([
        { value: rawCards[2], suit: suits[2] },
        { value: rawCards[3], suit: suits[3], hidden: true },
      ]);
      await sleep(500);

      // ── Player hits (basic strategy: hit if < 17) ──
      const pHand = [rawCards[0], rawCards[1]];
      let hitIdx = 4;
      while (bjHandValue(pHand) < 17 && hitIdx < 7) {
        setStatusMsg("Player hits…");
        pHand.push(rawCards[hitIdx]);
        const snap = pHand.map((v, i) => ({ value: v, suit: suits[i < 2 ? i : hitIdx - 2 + 4] }));
        setPlayerCards(snap);
        setPlayerValue(bjHandValue(pHand));
        hitIdx++;
        await sleep(600);
      }

      const pValue = bjHandValue(pHand);

      // ── Check player bust ──
      if (pValue > 21) {
        setStatusMsg("Player busts!");
        setPhase("done");
        user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);
        SOUNDS.blackjack.loss();
        toast.error("Busted!");
        setLoading(false);
        return;
      }

      setStatusMsg("Player stands.");
      await sleep(500);

      // ── Dealer reveals hole card ──
      setStatusMsg("Dealer reveals…");
      const dHand = [rawCards[2], rawCards[3]];
      setDealerCards([
        { value: rawCards[2], suit: suits[2] },
        { value: rawCards[3], suit: suits[3] },
      ]);
      setDealerValue(bjHandValue(dHand));
      await sleep(600);

      // ── Dealer hits ──
      let dHitIdx = 7;
      while (bjHandValue(dHand) < 17 && dHitIdx < 10) {
        setStatusMsg("Dealer hits…");
        dHand.push(rawCards[dHitIdx]);
        setDealerCards(dHand.map((v, i) => ({
          value: v,
          suit: i < 2 ? suits[i + 2] : suits[dHitIdx - 5 + 7],
        })));
        setDealerValue(bjHandValue(dHand));
        dHitIdx++;
        await sleep(600);
      }

      await sleep(400);
      setStatusMsg("");
      setPhase("done");
      user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);

      if (data.result === "win") {
        if (data.multiplier === 1.0) {
          toast("Push — bet returned!", { icon: "🤝" });
        } else if (data.multiplier >= 2.4) {
          SOUNDS.blackjack.win();
          toast.success(`Blackjack! Won ${formatCoins(data.payout)} coins!`);
        } else {
          SOUNDS.blackjack.win();
          toast.success(`Won ${formatCoins(data.payout)} coins!`);
        }
      } else {
        SOUNDS.blackjack.loss();
        toast.error("Dealer wins — better luck next time!");
      }
    } catch (err: unknown) {
      toast.error(extractApiError(err));
      setPhase("idle");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setPhase("idle");
    setResult(null);
    setPlayerCards([]);
    setDealerCards([]);
    setPlayerValue(0);
    setDealerValue(null);
    setStatusMsg("");
  };

  const resultLabel = () => {
    if (!result) return null;
    if (result.result === "win") {
      if (result.multiplier === 1.0) return { text: "Push — bet returned", color: "text-gold-400", border: "border-gold-400/30" };
      if (result.multiplier >= 2.4) return { text: `Blackjack! +${formatCoins(result.payout)}`, color: "text-gold-400", border: "border-gold-400/30" };
      return { text: `You win! +${formatCoins(result.payout)}`, color: "text-brand-500", border: "border-brand-500/30" };
    }
    return { text: "Dealer wins", color: "text-red-400", border: "border-red-500/30" };
  };

  const rl = phase === "done" ? resultLabel() : null;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4 font-display">♠ Blackjack</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up to save →</Link>
          </div>
        )}

        {/* ── Table ── */}
        <div
          className="card mb-4 py-6 px-5 min-h-[260px] flex flex-col justify-center"
          style={{ background: "linear-gradient(145deg, rgba(16,185,129,0.04) 0%, #0d1425 100%)" }}
        >
          {phase === "idle" ? (
            <p className="text-center text-gray-600 text-sm">Place your bet and deal</p>
          ) : (
            <div className="space-y-5">
              {/* Dealer hand */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Dealer</span>
                  {dealerValue !== null && (
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${dealerValue > 21 ? "text-red-400 bg-red-400/10" : "text-white bg-white/5"}`}>
                      {dealerValue > 21 ? "Bust" : dealerValue}
                    </span>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap min-h-[80px]">
                  {dealerCards.map((c, i) => (
                    <PlayingCard key={i} value={c.value} suit={c.suit} hidden={c.hidden} />
                  ))}
                </div>
              </div>

              {/* Status */}
              {statusMsg && (
                <p className="text-center text-xs text-gray-500 italic">{statusMsg}</p>
              )}

              {/* Player hand */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">You</span>
                  {playerCards.length > 0 && (
                    <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                      playerValue > 21 ? "text-red-400 bg-red-400/10"
                      : playerValue === 21 ? "text-gold-400 bg-gold-400/10"
                      : "text-white bg-white/5"
                    }`}>
                      {playerValue > 21 ? "Bust" : playerValue === 21 ? "21!" : playerValue}
                    </span>
                  )}
                </div>
                <div className="flex gap-2 flex-wrap min-h-[80px]">
                  {playerCards.map((c, i) => (
                    <PlayingCard key={i} value={c.value} suit={c.suit} />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Result banner ── */}
        {rl && (
          <div className={`card mb-4 py-3 text-center border ${rl.border}`}>
            <span className={`text-xl font-black font-display ${rl.color}`}>{rl.text}</span>
          </div>
        )}

        {/* ── Controls ── */}
        <div className="card space-y-4">
          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input
                type="number" className="input" min={1} max={balance}
                value={betAmount}
                onChange={(e) => setBetAmount(Number(e.target.value))}
                disabled={phase === "animating"}
              />
              <button className="btn-secondary px-3" disabled={phase === "animating"}
                onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" disabled={phase === "animating"}
                onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}>2×</button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            <div className="bg-surface-700 rounded-lg p-2">
              <div className="text-gray-400 text-xs">Blackjack</div>
              <div className="font-bold text-gold-400">2.4×</div>
            </div>
            <div className="bg-surface-700 rounded-lg p-2">
              <div className="text-gray-400 text-xs">Win</div>
              <div className="font-bold text-brand-500">1.98×</div>
            </div>
            <div className="bg-surface-700 rounded-lg p-2">
              <div className="text-gray-400 text-xs">Push</div>
              <div className="font-bold text-white">1.0×</div>
            </div>
          </div>

          {phase !== "done" ? (
            <button
              onClick={handleDeal}
              disabled={loading || phase === "animating"}
              className="btn-primary w-full text-lg py-3"
            >
              {phase === "animating" ? "Playing…" : "Deal"}
            </button>
          ) : (
            <button onClick={handleReset} className="btn-primary w-full text-lg py-3">
              Deal Again
            </button>
          )}
        </div>

        {/* ── Provably fair ── */}
        {phase === "done" && result && result.serverSeedHash !== "guest-mode" && (
          <div className="card mt-4">
            <details className="text-xs text-gray-500">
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
