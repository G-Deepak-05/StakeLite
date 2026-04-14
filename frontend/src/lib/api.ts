import axios from "axios";
import Cookies from "js-cookie";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";

const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = Cookies.get("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      Cookies.remove("token");
      window.location.href = "/auth/login";
    }
    return Promise.reject(err);
  }
);

// Auth
export const register = (email: string, password: string, guestBalance?: number) =>
  api.post("/api/auth/register", { email, password, guestBalance }).then((r) => r.data);

export const login = (email: string, password: string) =>
  api.post("/api/auth/login", { email, password }).then((r) => r.data);

// Wallet
export const getBalance = () =>
  api.get("/api/wallet/balance").then((r) => r.data.balance as number);

export const claimDailyReward = () =>
  api.post("/api/wallet/daily-reward").then((r) => r.data.balance as number);

export const getTransactions = () =>
  api.get("/api/wallet/transactions").then((r) => r.data);

// Games
export const playDice = (betAmount: number, clientSeed: string, diceTarget: number, diceOver: boolean) =>
  api.post("/api/games/dice", { betAmount, clientSeed, diceTarget, diceOver }).then((r) => r.data);

export const playCoinFlip = (betAmount: number, clientSeed: string) =>
  api.post("/api/games/coinflip", { betAmount, clientSeed }).then((r) => r.data);

export const playCrash = (betAmount: number, clientSeed: string, crashTarget: number) =>
  api.post("/api/games/crash", { betAmount, clientSeed, crashTarget }).then((r) => r.data);

export const playRoulette = (betAmount: number, clientSeed: string, roulettePick: string) =>
  api.post("/api/games/roulette", { betAmount, clientSeed, roulettePick }).then((r) => r.data);

export const playSlots = (betAmount: number, clientSeed: string) =>
  api.post("/api/games/slots", { betAmount, clientSeed }).then((r) => r.data);

export const playMines = (betAmount: number, clientSeed: string, mineCount: number) =>
  api.post("/api/games/mines", { betAmount, clientSeed, mineCount }).then((r) => r.data);

export const playPlinko = (betAmount: number, clientSeed: string, plinkoRisk: string) =>
  api.post("/api/games/plinko", { betAmount, clientSeed, plinkoRisk }).then((r) => r.data);

export const playWheel = (betAmount: number, clientSeed: string, wheelPick: string) =>
  api.post("/api/games/wheel", { betAmount, clientSeed, wheelPick }).then((r) => r.data);

export const playHiLo = (betAmount: number, clientSeed: string, hiloCurrentCard: number, hiloGuess: string) =>
  api.post("/api/games/hilo", { betAmount, clientSeed, hiloCurrentCard, hiloGuess }).then((r) => r.data);

export const playKeno = (betAmount: number, clientSeed: string, kenoNumbers: number[]) =>
  api.post("/api/games/keno", { betAmount, clientSeed, kenoNumbers }).then((r) => r.data);

export const playBlackjack = (betAmount: number, clientSeed: string) =>
  api.post("/api/games/blackjack", { betAmount, clientSeed }).then((r) => r.data);

export const playTower = (betAmount: number, clientSeed: string) =>
  api.post("/api/games/tower", { betAmount, clientSeed }).then((r) => r.data);

// Leaderboard
export const getLeaderboard = () =>
  api.get("/api/leaderboard").then((r) => r.data);

// User Profile
export const clearActivity = () =>
  api.delete("/api/users/me/activity").then((r) => r.data);

export const deleteAccount = () =>
  api.delete("/api/users/me").then((r) => r.data);

export default api;
