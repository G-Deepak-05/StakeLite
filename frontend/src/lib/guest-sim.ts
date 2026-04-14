import { BetResponse } from "@/types";
import { generateClientSeed } from "@/lib/utils";

const GUEST_NONCE = () => Date.now();

function base(partial: Partial<BetResponse> & { result: "win" | "lose"; payout: number; newBalance: number }): BetResponse {
  return {
    betId: crypto.randomUUID(),
    serverSeedHash: "guest-mode",
    clientSeed: generateClientSeed(),
    nonce: GUEST_NONCE(),
    rolledValue: 0,
    multiplier: 1,
    ...partial,
  } as BetResponse;
}

export function guestDice(betAmount: number, balance: number, target: number, over: boolean): BetResponse {
  const rolled = parseFloat((Math.random() * 100).toFixed(2));
  const win = over ? rolled > target : rolled < target;
  const winChance = over ? 100 - target : target;
  const multiplier = parseFloat((0.99 / (winChance / 100)).toFixed(4));
  const payout = win ? betAmount * multiplier : 0;
  return base({ result: win ? "win" : "lose", payout, newBalance: balance - betAmount + payout, rolledValue: rolled, multiplier });
}

export function guestCoinFlip(betAmount: number, balance: number): BetResponse {
  const win = Math.random() < 0.5;
  const payout = win ? betAmount * 1.98 : 0;
  return base({ result: win ? "win" : "lose", payout, newBalance: balance - betAmount + payout, rolledValue: win ? 1 : 0, multiplier: 1.98 });
}

export function guestCrash(betAmount: number, balance: number, cashOutAt: number): BetResponse {
  const r = Math.random();
  const crashPoint = r >= 0.99 ? 1.0 : parseFloat(Math.min(9999, 0.99 / (1 - r)).toFixed(2));
  const win = cashOutAt <= crashPoint;
  const payout = win ? betAmount * cashOutAt : 0;
  return base({ result: win ? "win" : "lose", payout, newBalance: balance - betAmount + payout, rolledValue: crashPoint, multiplier: win ? cashOutAt : crashPoint });
}

const RED_NUMBERS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
export function guestRoulette(betAmount: number, balance: number, pick: string): BetResponse {
  const num = Math.floor(Math.random() * 37);
  const color = num === 0 ? "green" : RED_NUMBERS.has(num) ? "red" : "black";
  const win = color === pick;
  const mult = pick === "green" ? 14 : 1.98;
  const payout = win ? betAmount * mult : 0;
  return base({ result: win ? "win" : "lose", payout, newBalance: balance - betAmount + payout, rouletteNumber: num, rouletteOutcome: color, multiplier: mult });
}

const SLOT_SYMBOLS = ["seven", "diamond", "bar", "cherry", "lemon", "grape"];
const SLOT_WEIGHTS =  [1,       2,         3,     5,        7,        10];
const SLOT_PAYOUTS: Record<string, number> = { seven: 50, diamond: 20, bar: 10, cherry: 5, lemon: 3, grape: 2 };
function weightedRandom(): string {
  const total = SLOT_WEIGHTS.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < SLOT_SYMBOLS.length; i++) { r -= SLOT_WEIGHTS[i]; if (r <= 0) return SLOT_SYMBOLS[i]; }
  return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1];
}
export function guestSlots(betAmount: number, balance: number): BetResponse {
  const reels = [weightedRandom(), weightedRandom(), weightedRandom()];
  const win = reels[0] === reels[1] && reels[1] === reels[2];
  const multiplier = win ? SLOT_PAYOUTS[reels[0]] : 0;
  const payout = win ? betAmount * multiplier : 0;
  return base({ result: win ? "win" : "lose", payout, newBalance: balance - betAmount + payout, slotReels: reels, multiplier });
}

export function guestMines(betAmount: number, balance: number, mineCount: number): BetResponse {
  const positions = Array.from({ length: 25 }, (_, i) => i);
  for (let i = positions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [positions[i], positions[j]] = [positions[j], positions[i]];
  }
  const minePositions = positions.slice(0, mineCount);
  const pick = Math.floor(Math.random() * 25);
  const win = !minePositions.includes(pick);
  const safe = 25 - mineCount;
  const multiplier = parseFloat((Math.pow(25 / safe, safe / 5) * 0.99).toFixed(2));
  const payout = win ? betAmount * multiplier : 0;
  return base({ result: win ? "win" : "lose", payout, newBalance: balance - betAmount + payout, minePositions, multiplier: win ? multiplier : 0 });
}

const PLINKO_MULTS: Record<string, number[]> = {
  low:    [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
  medium: [13,  3.0, 1.3, 0.7, 0.4, 0.7, 1.3, 3.0, 13],
  high:   [29,  4.0, 1.5, 0.3, 0.2, 0.3, 1.5, 4.0, 29],
};
export function guestPlinko(betAmount: number, balance: number, risk: string): BetResponse {
  const path: string[] = Array.from({ length: 8 }, () => Math.random() < 0.5 ? "L" : "R");
  const slot = path.filter(p => p === "R").length;
  const multiplier = PLINKO_MULTS[risk]?.[slot] ?? 1;
  const payout = betAmount * multiplier;
  return base({ result: multiplier >= 1 ? "win" : "lose", payout, newBalance: balance - betAmount + payout, plinkoPath: path, plinkoSlot: slot, multiplier });
}

// Wheel: 20 segments — 8 silver, 6 blue, 3 green, 2 yellow, 1 red
const WHEEL_SEGS = [
  ...Array(8).fill("silver"), ...Array(6).fill("blue"),
  ...Array(3).fill("green"),  ...Array(2).fill("yellow"), "red",
];
const WHEEL_PAYOUTS: Record<string, number> = {
  silver: 2.5, blue: 3.3, green: 6.6, yellow: 9.9, red: 19.8,
};
export function guestWheel(betAmount: number, balance: number, pick: string): BetResponse {
  const segment = Math.floor(Math.random() * 20);
  const outcome = WHEEL_SEGS[segment];
  const win = outcome === pick;
  const multiplier = win ? WHEEL_PAYOUTS[pick] ?? 0 : 0;
  const payout = win ? betAmount * multiplier : 0;
  return base({ result: win ? "win" : "lose", payout, newBalance: balance - betAmount + payout, rolledValue: segment, multiplier, wheelSegment: segment });
}

// HiLo: guess higher or lower than current card (1-13)
export function guestHiLo(betAmount: number, balance: number, currentCard: number, guess: "higher" | "lower"): BetResponse {
  const nextCard = Math.floor(Math.random() * 13) + 1;
  const win = guess === "higher" ? nextCard > currentCard : nextCard < currentCard;
  const winningCount = guess === "higher" ? 13 - currentCard : currentCard - 1;
  const multiplier = winningCount > 0 ? parseFloat((0.99 / (winningCount / 13)).toFixed(2)) : 0;
  const payout = win ? betAmount * multiplier : 0;
  return base({ result: win ? "win" : "lose", payout, newBalance: balance - betAmount + payout, rolledValue: nextCard, multiplier: win ? multiplier : 0, hiloNextCard: nextCard });
}

// Keno: pick 5 from 1-20, draw 5 — payouts: 2→1.5×, 3→5×, 4→40×, 5→500×
const KENO_PAYOUTS = [0, 0, 1.5, 5, 40, 500];
export function guestKeno(betAmount: number, balance: number, picks: number[]): BetResponse {
  const pool = Array.from({ length: 20 }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const drawn = pool.slice(0, 5);
  const drawnSet = new Set(drawn);
  const matches = picks.filter(p => drawnSet.has(p)).length;
  const multiplier = KENO_PAYOUTS[matches] ?? 0;
  const payout = betAmount * multiplier;
  return base({ result: multiplier > 0 ? "win" : "lose", payout, newBalance: balance - betAmount + payout, rolledValue: matches, multiplier, kenoDrawn: drawn, kenoMatches: matches });
}
