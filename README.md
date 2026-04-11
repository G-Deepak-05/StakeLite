# StakeLite — Virtual Betting Platform

> **Disclaimer:** No real gambling. No real money. Virtual coins only. Built for educational/portfolio purposes.

A full-stack casino-style platform with provably fair games, real-time crash animation, and zero-cost deployment.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, TypeScript, Tailwind CSS |
| Backend | Spring Boot 3, Java 21 |
| Database | PostgreSQL (Supabase free tier) |
| Auth | JWT (custom, no third-party) |
| Frontend hosting | Vercel (free) |
| Backend hosting | Render (free web service) |

---

## Project Structure

```
StakeLite/
├── backend/        # Spring Boot REST API
├── frontend/       # Next.js app
└── db/
    └── schema.sql  # PostgreSQL schema
```

---

## Quick Start (Local)

### Prerequisites
- Java 21+, Maven 3.9+
- Node.js 20+
- PostgreSQL running locally

### 1. Database
```bash
psql -U postgres -c "CREATE DATABASE stakelite;"
psql -U postgres -d stakelite -f db/schema.sql
```

### 2. Backend
```bash
cd backend
cp .env.example .env        # fill in your values
mvn spring-boot:run
# API available at http://localhost:8080
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env.local  # set NEXT_PUBLIC_API_URL
npm install
npm run dev
# App at http://localhost:3000
```

---

## API Reference

### Auth
| Method | Endpoint | Body |
|--------|----------|------|
| POST | `/api/auth/register` | `{ email, password }` |
| POST | `/api/auth/login` | `{ email, password }` |

### Wallet (requires Bearer token)
| Method | Endpoint | |
|--------|----------|-|
| GET | `/api/wallet/balance` | Current balance |
| POST | `/api/wallet/daily-reward` | Claim 100 coins |
| GET | `/api/wallet/transactions` | Last 50 transactions |

### Games (requires Bearer token)
| Method | Endpoint | Body |
|--------|----------|------|
| POST | `/api/games/dice` | `{ betAmount, clientSeed, diceTarget, diceOver }` |
| POST | `/api/games/coinflip` | `{ betAmount, clientSeed }` |
| POST | `/api/games/crash` | `{ betAmount, clientSeed, crashTarget }` |

### Leaderboard
| Method | Endpoint | |
|--------|----------|-|
| GET | `/api/leaderboard` | Top 20 players |

---

## Free Deployment

### Step 1 — Database (Supabase)
1. Create project at [supabase.com](https://supabase.com)
2. Run `db/schema.sql` in the SQL editor
3. Copy the connection string (Transaction pooler mode)

### Step 2 — Backend (Render)
1. Push backend folder to GitHub
2. Create new **Web Service** on [render.com](https://render.com)
3. Set environment variables (see `backend/.env.example`)
4. Deploy — free tier sleeps after inactivity (normal)

### Step 3 — Frontend (Vercel)
1. Push frontend folder to GitHub
2. Import on [vercel.com](https://vercel.com)
3. Set `NEXT_PUBLIC_API_URL` to your Render backend URL
4. Deploy

---

## Provably Fair System

Every game outcome is derived from:

```
roll = SHA256(serverSeed + ":" + clientSeed + ":" + nonce)
```

- **Server seed** — generated per bet, stored hashed until revealed
- **Client seed** — provided by the player's browser
- **Nonce** — auto-incremented bet count

The server seed hash is returned with every bet result so you can verify fairness after the fact.

---

## Games

| Game | Win Condition | House Edge |
|------|--------------|-----------|
| Dice | Roll over/under target | 1% |
| Coin Flip | Heads (roll < 0.5) | 1% (1.98× payout) |
| Crash | Crash point ≥ cash-out target | 1% |
