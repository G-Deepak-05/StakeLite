-- StakeLite Database Schema
-- Run against Supabase or any PostgreSQL 15+ instance

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   TEXT NOT NULL,
    balance         NUMERIC(18, 2) NOT NULL DEFAULT 1000.00,
    last_daily_reward TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_balance ON users (balance DESC);

-- Bets table
CREATE TABLE IF NOT EXISTS bets (
    id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    game             VARCHAR(20) NOT NULL CHECK (game IN ('DICE', 'CRASH', 'COINFLIP', 'ROULETTE', 'SLOTS', 'MINES', 'PLINKO', 'WHEEL', 'HILO', 'KENO', 'BLACKJACK', 'TOWER')),
    bet_amount       NUMERIC(18, 2) NOT NULL,
    result           VARCHAR(10) NOT NULL CHECK (result IN ('win', 'lose')),
    payout           NUMERIC(18, 2) NOT NULL,
    server_seed_hash TEXT NOT NULL,
    client_seed      TEXT NOT NULL,
    nonce            BIGINT NOT NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_bets_user_id ON bets (user_id, created_at DESC);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(20) NOT NULL CHECK (type IN ('BET', 'WIN', 'DAILY_REWARD', 'SIGNUP_BONUS')),
    amount      NUMERIC(18, 2) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions (user_id, created_at DESC);
