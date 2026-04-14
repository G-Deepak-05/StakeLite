export interface User {
  email: string;
  balance: number;
  token: string;
}

export interface BetResponse {
  betId: string;
  result: "win" | "lose";
  payout: number;
  newBalance: number;
  serverSeedHash: string;
  clientSeed: string;
  nonce: number;
  rolledValue: number;
  multiplier: number;
  // Roulette
  rouletteOutcome?: string;
  rouletteNumber?: number;
  // Slots
  slotReels?: string[];
  // Mines
  minePositions?: number[];
  // Plinko
  plinkoSlot?: number;
  plinkoPath?: string[];
  // Wheel
  wheelSegment?: number;
  // HiLo
  hiloNextCard?: number;
  // Keno
  kenoDrawn?: number[];
  kenoMatches?: number;
}

export interface LeaderboardEntry {
  rank: number;
  email: string;
  balance: number;
}

export interface Transaction {
  id: string;
  type: "BET" | "WIN" | "DAILY_REWARD" | "SIGNUP_BONUS";
  amount: number;
  createdAt: string;
}

export interface ApiError {
  error?: string;
  errors?: Record<string, string>;
}
