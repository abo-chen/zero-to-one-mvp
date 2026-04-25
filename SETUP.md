# Setup

## Prerequisites

- Node.js 20+
- pnpm (install via `npm i -g pnpm`)

## Install & Run

No `.env` file required — the database defaults to `file:./prisma/dev.db`. To customize, copy `.env.example` to `.env`.

Run the following command in your terminal first time. It will automatically install dependencies, run database migrations, seed the initial data, and start the development server:

```bash
pnpm run setup
```

After that, 

```bash
pnpm dev
```

to start dev server.

Open [http://localhost:3000](http://localhost:3000) — redirects to `/dashboard`.

## Key Routes

| Route | Description |
|---|---|
| `/signup?ref=1` | Driver sign-up (campaign 1) |
| `/vehicle-registration?driverId=<id>` | Add vehicles for a driver |
| `/dashboard` | Campaign analytics dashboard |

## Run Tests

```bash
pnpm test          # single run
pnpm test:watch    # watch mode
```

## Seed Data

3 campaigns are pre-seeded:
1. Facebook Q1 2026 (`facebook`)
2. Google Search Ads (`google`)
3. Driver Referral Program (`referral`)

Seed also includes sample drivers (Apr 1–25) with and without vehicles for dashboard testing.
