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
  // Blackjack: 10 card values 1-13
  // layout: [p0,p1,d0,d1,hit0,hit1,hit2,dhit0,dhit1,dhit2]
  blackjackCards?: number[];
  // Tower: 8-floor climb, 3 tiles each, 1 bomb per floor
  towerBombPositions?: number[];
  towerPlayerPicks?: number[];
  towerFloorsCleared?: number;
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
