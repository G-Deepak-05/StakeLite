"use client";

import { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/context/AuthContext";
import { playCrash } from "@/lib/api";
import { guestCrash } from "@/lib/guest-sim";
import { generateClientSeed, formatCoins, extractApiError } from "@/lib/utils";
import { SOUNDS } from "@/lib/sounds";
import { BetResponse } from "@/types";

type GameState = "waiting" | "running" | "crashed";
interface TrajectoryPoint { elapsed: number; mult: number; }

export default function CrashPage() {
  const { user, updateBalance, guestBalance, updateGuestBalance } = useAuth();
  const balance = user ? user.balance : guestBalance;

  const [betAmount, setBetAmount] = useState(10);
  const [cashOutAt, setCashOutAt] = useState(2.0);
  const [gameState, setGameState] = useState<GameState>("waiting");
  const [multiplier, setMultiplier] = useState(1.0);
  const [crashPoint, setCrashPoint] = useState<number | null>(null);
  const [result, setResult] = useState<BetResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<TrajectoryPoint[]>([]);
  const gameStateRef = useRef<GameState>("waiting");

  const syncCanvasSize = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { offsetWidth, offsetHeight } = canvas;
    if (canvas.width !== offsetWidth || canvas.height !== offsetHeight) {
      canvas.width = offsetWidth;
      canvas.height = offsetHeight;
    }
  }, []);

  const drawCanvas = useCallback((crashed: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    syncCanvasSize();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    if (W === 0 || H === 0) return;

    const points = pointsRef.current;

    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#080c18";
    ctx.fillRect(0, 0, W, H);

    // Subtle grid
    ctx.strokeStyle = "rgba(255,255,255,0.04)";
    ctx.lineWidth = 1;
    for (let i = 1; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(0, (H / 4) * i); ctx.lineTo(W, (H / 4) * i); ctx.stroke();
      ctx.beginPath(); ctx.moveTo((W / 4) * i, 0); ctx.lineTo((W / 4) * i, H); ctx.stroke();
    }

    const pad = 44;

    if (points.length < 2) {
      // Idle: rocket sitting at origin
      ctx.save();
      ctx.font = "30px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🚀", pad, H - pad);
      ctx.restore();
      return;
    }

    const maxElapsed = points[points.length - 1].elapsed;
    const maxMult = Math.max(points[points.length - 1].mult, 1.5);

    const toX = (e: number) => pad + (e / maxElapsed) * (W - pad * 2) * 0.9;
    const toY = (m: number) => (H - pad) - ((m - 1) / (maxMult - 1)) * (H - pad * 2) * 0.88;

    // Gradient fill under the curve
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    if (crashed) {
      grad.addColorStop(0, "rgba(239,68,68,0.25)");
      grad.addColorStop(1, "rgba(239,68,68,0.02)");
    } else {
      grad.addColorStop(0, "rgba(16,185,129,0.25)");
      grad.addColorStop(1, "rgba(16,185,129,0.02)");
    }
    ctx.beginPath();
    ctx.moveTo(toX(points[0].elapsed), H - pad);
    for (const p of points) ctx.lineTo(toX(p.elapsed), toY(p.mult));
    ctx.lineTo(toX(points[points.length - 1].elapsed), H - pad);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Trajectory line with glow
    ctx.shadowColor = crashed ? "#ef4444" : "#10b981";
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(toX(points[0].elapsed), toY(points[0].mult));
    for (const p of points) ctx.lineTo(toX(p.elapsed), toY(p.mult));
    ctx.strokeStyle = crashed ? "#ef4444" : "#10b981";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Rocket / explosion at the tip
    const last = points[points.length - 1];
    const lx = toX(last.elapsed);
    const ly = toY(last.mult);

    ctx.save();
    ctx.font = "30px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (crashed) {
      ctx.fillText("💥", lx, ly);
    } else {
      const prev = points[points.length - 2];
      const angle = Math.atan2(toY(prev.mult) - ly, toX(prev.elapsed) - lx);
      ctx.translate(lx, ly);
      // angle points from tip back to prev; flip + offset so nose faces forward-up
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillText("🚀", 0, 0);
    }
    ctx.restore();
  }, [syncCanvasSize]);

  useLayoutEffect(() => {
    syncCanvasSize();
    drawCanvas(false);
  }, [syncCanvasSize, drawCanvas]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ro = new ResizeObserver(() => {
      syncCanvasSize();
      drawCanvas(gameStateRef.current === "crashed");
    });
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [syncCanvasSize, drawCanvas]);

  const handleBet = async () => {
    if (betAmount > balance) { toast.error("Insufficient balance"); return; }
    setLoading(true);
    setResult(null);
    setCrashPoint(null);
    setMultiplier(1.0);
    pointsRef.current = [{ elapsed: 0, mult: 1.0 }];

    try {
      const data: BetResponse = user
        ? await playCrash(betAmount, generateClientSeed(), cashOutAt)
        : guestCrash(betAmount, balance, cashOutAt);
      setResult(data);
      user ? updateBalance(data.newBalance) : updateGuestBalance(data.newBalance);

      setGameState("running");
      gameStateRef.current = "running";
      startTimeRef.current = Date.now();
      const targetCrash = data.rolledValue;

      intervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const current = Math.pow(Math.E, elapsed * 0.4);

        if (current >= targetCrash) {
          pointsRef.current.push({ elapsed, mult: targetCrash });
          setMultiplier(targetCrash);
          setGameState("crashed");
          gameStateRef.current = "crashed";
          setCrashPoint(targetCrash);
          clearInterval(intervalRef.current!);
          drawCanvas(true);
          if (data.result === "win") { toast.success(`Cashed out at ${cashOutAt}× — Won ${formatCoins(data.payout)}!`); SOUNDS.crash.win(); }
          else { toast.error(`Crashed at ${targetCrash.toFixed(2)}×`); SOUNDS.crash.loss(); }
        } else {
          pointsRef.current.push({ elapsed, mult: parseFloat(current.toFixed(3)) });
          setMultiplier(parseFloat(current.toFixed(2)));
          drawCanvas(false);
        }
      }, 50);
    } catch (err: unknown) {
      toast.error(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);

  const multiplierColor = gameState === "crashed"
    ? "text-red-400"
    : multiplier >= cashOutAt ? "text-brand-500" : "text-white";

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-4">🚀 Crash</h1>

        {!user && (
          <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg px-4 py-2.5 text-sm text-yellow-400 mb-6 flex justify-between items-center">
            <span>Playing as guest · {formatCoins(balance)} coins</span>
            <Link href="/auth/register" className="underline font-semibold">Sign up to save progress →</Link>
          </div>
        )}

        {/* Rocket chart */}
        <div className="card mb-6 overflow-hidden p-0">
          <div className="relative" style={{ height: "280px" }}>
            <canvas
              ref={canvasRef}
              className="w-full h-full"
              style={{ display: "block" }}
            />
            {/* Multiplier overlay */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <div
                className={`text-6xl font-black transition-colors ${multiplierColor}`}
                style={{ textShadow: "0 2px 16px rgba(0,0,0,0.9)" }}
              >
                {multiplier.toFixed(2)}×
              </div>
              <div
                className="mt-2 text-sm text-gray-400"
                style={{ textShadow: "0 1px 6px rgba(0,0,0,0.95)" }}
              >
                {gameState === "waiting" && "Place your bet to start"}
                {gameState === "running" && `Auto cash-out at ${cashOutAt}×`}
                {gameState === "crashed" && `Crashed at ${crashPoint?.toFixed(2)}×`}
              </div>
            </div>
          </div>
        </div>

        <div className="card space-y-5">
          <div>
            <label className="label">Bet Amount</label>
            <div className="flex gap-2">
              <input type="number" className="input" min={1} max={balance}
                value={betAmount} onChange={(e) => setBetAmount(Number(e.target.value))}
                disabled={gameState === "running"} />
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.floor(betAmount / 2))}>½</button>
              <button className="btn-secondary px-3" onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}>2×</button>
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
