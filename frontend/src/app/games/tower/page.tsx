"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playTower } from "@/lib/api";
import { guestTower } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

// ── Constants ─────────────────────────────────────────────────────────────────

const FLOORS = 8;
const TOWER_MULTS = [0, 1.49, 2.22, 3.30, 4.92, 7.33, 10.92, 16.27, 24.24];

// ── Types ─────────────────────────────────────────────────────────────────────

type Phase = "idle" | "animating" | "done";

interface FloorState {
  bomb: number;   // tile index (0-2) of bomb
  pick: number;   // tile index (0-2) player "picked"
  safe: boolean;  // was the pick safe?
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function TowerPage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<BetResponse | null>(null);
  const [floors, setFloors] = useState<FloorState[]>([]);
  const [activeFloor, setActiveFloor] = useState(-1);
  const [loading, setLoading] = useState(false);

  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

  const handleStart = async () => {
    if (betAmount < 1) { toast.error("Minimum bet is 1"); return; }
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }

    setLoading(true);
    setPhase("animating");
    setFloors([]);
    setActiveFloor(-1);
    setResult(null);

    try {
      const data: BetResponse = user
        ? await playTower(betAmount, generateClientSeed())
        : guestTower(betAmount, balance);

      setResult(data);

      const bombs = data.towerBombPositions ?? [];
      const picks = data.towerPlayerPicks ?? [];

      // Animate floor by floor, bottom (0) to top (FLOORS-1)
      for (let i = 0; i < FLOORS; i++) {
        setActiveFloor(i);
        await sleep(650);

        const safe = picks[i] !== bombs[i];
        setFloors((prev) => [...prev, { bomb: bombs[i], pick: picks[i], safe }]);

        if (!safe) {
          // Hit bomb — stop here
          await sleep(400);
          break;
        }
      }

      await sleep(400);
      setActiveFloor(-1);
      setPhase("done");
      user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);

      const cleared = data.towerFloorsCleared ?? 0;
      if (data.result === "win") {
        SOUNDS.tower.win();
        toast.success(`Climbed ${cleared} floor${cleared !== 1 ? "s" : ""}! Won ${formatCoins(data.payout)} coins!`);
      } else {
        SOUNDS.tower.loss();
        toast.error("Bomb! Better luck next time.");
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
    setFloors([]);
    setActiveFloor(-1);
  };

  // ── Render a single floor row ──────────────────────────────────────────────
  // floorIdx 0 = bottom (first floor to climb), 7 = top
  // UI renders top-to-bottom visually (highest floor first)

  const renderFloor = (visualRow: number) => {
    const floorIdx = FLOORS - 1 - visualRow; // convert visual row to logical floor
    const revealed = floors[floorIdx];
    const isActive = activeFloor === floorIdx && phase === "animating";
    const isPast = floors.length > floorIdx;
    const isFuture = !isPast && !isActive && phase !== "idle";
    const mult = TOWER_MULTS[floorIdx + 1];

    return (
      <div
        key={floorIdx}
        className={`flex items-center gap-3 transition-all duration-300 ${isActive ? "scale-[1.03]" : ""}`}
      >
        {/* Floor label */}
        <div className="w-10 text-right flex-shrink-0">
          <span className="text-xs text-gray-600 font-mono">{floorIdx + 1}</span>
        </div>

        {/* Three tiles */}
        <div className="flex gap-2">
          {[0, 1, 2].map((tile) => {
            let bg = "rgba(255,255,255,0.03)";
            let border = "rgba(255,255,255,0.07)";
            let content: React.ReactNode = null;
            let shadow = "";

            if (revealed) {
              if (tile === revealed.bomb) {
                bg = "rgba(239,68,68,0.15)";
                border = "rgba(239,68,68,0.4)";
                content = <span className="text-base">💣</span>;
                if (!revealed.safe) shadow = "0 0 12px rgba(239,68,68,0.4)";
              } else if (tile === revealed.pick && revealed.safe) {
                bg = "rgba(16,185,129,0.15)";
                border = "rgba(16,185,129,0.4)";
                content = <span className="text-base text-brand-400">✓</span>;
              }
            } else if (isActive) {
              bg = "rgba(74,222,128,0.07)";
              border = "rgba(74,222,128,0.3)";
            } else if (isFuture) {
              bg = "rgba(255,255,255,0.01)";
              border = "rgba(255,255,255,0.04)";
            }

            return (
              <div
                key={tile}
                className={`w-12 h-10 rounded-lg flex items-center justify-center transition-all duration-400 ${isActive ? "animate-pulse" : ""}`}
                style={{
                  background: bg,
                  border: `1.5px solid ${border}`,
                  boxShadow: shadow,
                }}
              >
                {content}
              </div>
            );
          })}
        </div>

        {/* Multiplier label */}
        <div className="w-14 flex-shrink-0">
          {revealed?.safe ? (
            <span className="text-xs font-bold text-brand-400">{mult}×</span>
          ) : isPast && !revealed?.safe ? null : (
            <span className="text-xs text-gray-700">{mult}×</span>
          )}
        </div>
      </div>
    );
  };

  const cleared = result?.towerFloorsCleared ?? 0;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-md mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4 font-display">🗼 Tower</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up to save →</Link>
          </div>
        )}

        {/* ── Tower grid ── */}
        <div
          className="card mb-4 py-5 px-4"
          style={{ background: "linear-gradient(145deg, rgba(74,222,128,0.03) 0%, #0d1425 100%)" }}
        >
          {/* Header */}
          <div className="flex items-center gap-3 mb-3 pb-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            <div className="w-10" />
            <div className="flex gap-2">
              {["A", "B", "C"].map((l) => (
                <div key={l} className="w-12 text-center text-xs text-gray-600">{l}</div>
              ))}
            </div>
            <div className="w-14 text-xs text-gray-600">Pays</div>
          </div>

          {/* Floors (top to bottom visually) */}
          <div className="space-y-1.5">
            {Array.from({ length: FLOORS }, (_, i) => renderFloor(i))}
          </div>

          {/* Idle hint */}
          {phase === "idle" && (
            <p className="text-center text-xs text-gray-700 mt-4">3 tiles per floor · 1 bomb · climb all 8 for 24.24×</p>
          )}

          {/* Active multiplier during animation */}
          {phase === "animating" && floors.length > 0 && floors[floors.length - 1].safe && (
            <div className="mt-3 text-center">
              <span className="text-sm text-brand-400 font-bold">
                {floors.length} floor{floors.length !== 1 ? "s" : ""} cleared · {TOWER_MULTS[floors.length]}×
              </span>
            </div>
          )}
        </div>

        {/* ── Result banner ── */}
        {phase === "done" && result && (
          <div
            className={`card mb-4 py-3 text-center border ${result.result === "win" ? "border-brand-500/30" : "border-red-500/30"}`}
          >
            {result.result === "win" ? (
              <div>
                <div className="text-xl font-black font-display text-brand-500">
                  Climbed {cleared} floor{cleared !== 1 ? "s" : ""}!
                </div>
                <div className="text-sm text-gray-400 mt-1">+{formatCoins(result.payout)} coins · {TOWER_MULTS[cleared]}×</div>
              </div>
            ) : (
              <div className="text-xl font-black font-display text-red-400">💣 Bomb on floor {cleared + 1}!</div>
            )}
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

          {/* Quick multiplier preview */}
          <div className="grid grid-cols-4 gap-1.5 text-center text-xs">
            {[1, 2, 4, 8].map((f) => (
              <div key={f} className="bg-surface-700 rounded-lg py-1.5">
                <div className="text-gray-500">Floor {f}</div>
                <div className="font-bold text-brand-400">{TOWER_MULTS[f]}×</div>
              </div>
            ))}
          </div>

          {phase !== "done" ? (
            <button
              onClick={handleStart}
              disabled={loading || phase === "animating"}
              className="btn-primary w-full text-lg py-3"
            >
              {phase === "animating" ? "Climbing…" : "Start Climb"}
            </button>
          ) : (
            <button onClick={handleReset} className="btn-primary w-full text-lg py-3">
              Climb Again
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
