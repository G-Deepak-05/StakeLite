"use client";

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playWheel } from "@/lib/api";
import { guestWheel } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

// 20 segments: 8 silver, 6 blue, 3 green, 2 yellow, 1 red
const SEG_COUNT = 20;
const SEG_COLORS = [
  ...Array(8).fill("#94a3b8"),
  ...Array(6).fill("#3b82f6"),
  ...Array(3).fill("#10b981"),
  ...Array(2).fill("#fbbf24"),
  "#ef4444",
];

const COLOR_INFO = [
  { name: "silver", label: "Silver", hex: "#94a3b8", count: 8,  mult: 2.5  },
  { name: "blue",   label: "Blue",   hex: "#3b82f6", count: 6,  mult: 3.3  },
  { name: "green",  label: "Green",  hex: "#10b981", count: 3,  mult: 6.6  },
  { name: "yellow", label: "Yellow", hex: "#fbbf24", count: 2,  mult: 9.9  },
  { name: "red",    label: "Red",    hex: "#ef4444", count: 1,  mult: 19.8 },
];

// Index of segment i in SEG_COLORS array → color name
const segmentColor = (i: number) => COLOR_INFO.find(c => SEG_COLORS[i] === c.hex)?.name ?? "silver";

type GameState = "idle" | "spinning" | "done";

const easeOut = (t: number) => 1 - Math.pow(1 - t, 4);

export default function WheelPage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [pick, setPick] = useState("silver");
  const [gameState, setGameState] = useState<GameState>("idle");
  const [result, setResult] = useState<BetResponse | null>(null);
  const [winColor, setWinColor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef(0);
  const animRef = useRef(0);
  const spinFromRef = useRef(0);
  const spinToRef = useRef(0);
  const spinStartRef = useRef(0);
  const SPIN_DURATION = 4000;

  const syncSize = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    if (c.width !== c.offsetWidth || c.height !== c.offsetHeight) {
      c.width = c.offsetWidth;
      c.height = c.offsetHeight;
    }
  }, []);

  const drawWheel = useCallback((rotation: number, landed?: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    syncSize();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    if (!W || !H) return;

    const cx = W / 2, cy = H / 2;
    const radius = Math.min(W, H) * 0.44;
    const segAngle = (2 * Math.PI) / SEG_COUNT;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#080c18";
    ctx.fillRect(0, 0, W, H);

    // Draw segments
    for (let i = 0; i < SEG_COUNT; i++) {
      const start = rotation + i * segAngle;
      const end = start + segAngle;
      const isLanded = landed === i;

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = SEG_COLORS[i];
      ctx.globalAlpha = isLanded ? 1 : 0.82;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#080c18";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Glow on landed segment
      if (isLanded) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, start, end);
        ctx.closePath();
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fill();
      }
    }

    // Center cap
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = "#0d1425";
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Pointer (top)
    const py = cy - radius - 4;
    ctx.beginPath();
    ctx.moveTo(cx, py + 14);
    ctx.lineTo(cx - 9, py - 4);
    ctx.lineTo(cx + 9, py - 4);
    ctx.closePath();
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 8;
    ctx.fill();
    ctx.shadowBlur = 0;
  }, [syncSize]);

  useLayoutEffect(() => {
    syncSize();
    drawWheel(rotationRef.current);
  }, [syncSize, drawWheel]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ro = new ResizeObserver(() => { syncSize(); drawWheel(rotationRef.current); });
    ro.observe(c);
    return () => ro.disconnect();
  }, [syncSize, drawWheel]);

  const startSpin = useCallback((targetSegment: number, onComplete: () => void) => {
    const segAngle = (2 * Math.PI) / SEG_COUNT;
    const targetAngle = -Math.PI / 2 - (targetSegment + 0.5) * segAngle;
    const spins = 6 + Math.floor(Math.random() * 3);
    const from = rotationRef.current;
    let to = targetAngle - spins * 2 * Math.PI;
    while (to > from) to -= 2 * Math.PI;

    spinFromRef.current = from;
    spinToRef.current = to;
    spinStartRef.current = performance.now();

    const animate = (now: number) => {
      const t = Math.min((now - spinStartRef.current) / SPIN_DURATION, 1);
      const eased = easeOut(t);
      const current = from + (to - from) * eased;
      rotationRef.current = current;
      drawWheel(current, t === 1 ? targetSegment : undefined);
      if (t < 1) {
        animRef.current = requestAnimationFrame(animate);
      } else {
        rotationRef.current = to;
        drawWheel(to, targetSegment);
        setGameState("done");
        onComplete();          // ← fires only once the wheel has fully stopped
      }
    };
    animRef.current = requestAnimationFrame(animate);
  }, [drawWheel]);

  const handleBet = async () => {
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }
    setLoading(true);
    setResult(null);
    setWinColor(null);
    setGameState("spinning");

    try {
      const data: BetResponse = user
        ? await playWheel(betAmount, generateClientSeed(), pick)
        : guestWheel(betAmount, balance, pick);
      const seg = data.wheelSegment ?? 0;
      const landed = segmentColor(seg);
      setWinColor(landed);

      startSpin(seg, () => {
        // Only called after the wheel has fully stopped
        setResult(data);
        user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);
        if (data.result === "win") { toast.success(`${landed.toUpperCase()} — Won ${formatCoins(data.payout)}!`); SOUNDS.wheel.win(); }
        else { toast.error(`Landed on ${landed.toUpperCase()} — Lost`); SOUNDS.wheel.loss(); }
      });
    } catch (err: unknown) {
      toast.error(extractApiError(err));
      setGameState("idle");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => () => cancelAnimationFrame(animRef.current), []);

  const pickedInfo = COLOR_INFO.find(c => c.name === pick)!;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">🎠 Wheel</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up →</Link>
          </div>
        )}

        {/* Wheel canvas */}
        <div className="card mb-6 overflow-hidden p-0">
          <div style={{ height: "280px", position: "relative" }}>
            <canvas ref={canvasRef} className="w-full h-full" style={{ display: "block" }} />
            {/* Status overlay */}
            {gameState === "idle" && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-sm text-gray-500 font-medium" style={{ textShadow: "0 1px 6px rgba(0,0,0,0.9)" }}>
                  Pick a color and spin
                </div>
              </div>
            )}
            {gameState === "done" && winColor && (
              <div className="absolute bottom-4 left-0 right-0 flex justify-center pointer-events-none">
                <span
                  className="px-4 py-1.5 rounded-full text-sm font-bold"
                  style={{
                    background: COLOR_INFO.find(c => c.name === winColor)?.hex + "22",
                    border: `1px solid ${COLOR_INFO.find(c => c.name === winColor)?.hex}55`,
                    color: COLOR_INFO.find(c => c.name === winColor)?.hex,
                    textShadow: "0 1px 6px rgba(0,0,0,0.9)",
                  }}
                >
                  {winColor.toUpperCase()}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="card space-y-5">
          {/* Color picker */}
          <div>
            <label className="label">Pick a Color</label>
            <div className="flex gap-2 flex-wrap">
              {COLOR_INFO.map(c => (
                <button
                  key={c.name}
                  onClick={() => setPick(c.name)}
                  disabled={gameState === "spinning"}
                  className="flex-1 min-w-[60px] py-2.5 rounded-xl text-xs font-bold transition-all"
                  style={{
                    background: pick === c.name ? c.hex + "33" : "rgba(255,255,255,0.04)",
                    border: `1.5px solid ${pick === c.name ? c.hex : "rgba(255,255,255,0.08)"}`,
                    color: pick === c.name ? c.hex : "#9ca3af",
                  }}
                >
                  <div className="text-base mb-0.5">
                    <span style={{ display: "inline-block", width: 10, height: 10, borderRadius: "50%", background: c.hex, marginRight: 4, verticalAlign: "middle" }} />
                  </div>
                  {c.label}
                  <div style={{ color: pick === c.name ? c.hex : "#6b7280" }} className="font-normal mt-0.5">{c.mult}×</div>
                </button>
              ))}
            </div>
          </div>

          {/* Bet amount */}
          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input type="number" className="input" min={1} max={balance}
                value={betAmount} onChange={e => setBetAmount(Number(e.target.value))}
                disabled={gameState === "spinning"} />
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}>2×</button>
            </div>
          </div>

          {/* Info row */}
          <div className="grid grid-cols-3 gap-3 text-center text-sm">
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Chance</div>
              <div className="font-bold text-white">{((pickedInfo.count / SEG_COUNT) * 100).toFixed(0)}%</div>
            </div>
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Multiplier</div>
              <div className="font-bold text-brand-500">{pickedInfo.mult}×</div>
            </div>
            <div className="bg-surface-700 rounded-lg p-3">
              <div className="text-gray-400">Payout</div>
              <div className="font-bold text-brand-500">{formatCoins(betAmount * pickedInfo.mult)}</div>
            </div>
          </div>

          <button onClick={handleBet} disabled={loading || gameState === "spinning" || betAmount < 1}
            className="btn-primary w-full text-lg py-3">
            {loading ? "Placing bet…" : gameState === "spinning" ? "Spinning…" : "Spin"}
          </button>
        </div>

        {result && gameState === "done" && (
          <div className={`card mt-6 text-center ${result.result === "win" ? "border-brand-500" : "border-red-500"}`}>
            <div className={`text-2xl font-black mb-1 ${result.result === "win" ? "text-brand-500" : "text-red-400"}`}>
              {result.result === "win"
                ? `Won ${formatCoins(result.payout)} coins`
                : `Lost · Landed on ${winColor?.toUpperCase()}`}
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
