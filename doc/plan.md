# Driver Onboarding MVP — Implementation & Testing Plan

## Context

A logistics startup needs a driver sign-up flow and campaign dashboard to track which acquisition channels convert best. This is an MVP scoped to 4–8 hours. The stack is Next.js App Router + Tailwind CSS + shadcn/ui + Prisma + SQLite.

Core constraints (from `.clauderules`):
- **API-first**: All business logic via RESTful API routes (`app/api/...`), preparing for Phase 2 React Native.
- **Component segregation**: Server Components by default; Client Components (`"use client"`) only when interactivity is required.
- **Form validation**: `zod` + `react-hook-form` for all data validation.
- **Database access**: All queries through Prisma Client (`lib/prisma.ts`). No raw SQL except for complex dashboard aggregations.
- **TypeScript strict mode**: No `any` types.

---

## 1. Database Schema

Three tables with the following relations:

```
Campaign (1) ──< Driver (N) ──< Vehicle (N)
```

### Campaign

| Column      | Type     | Notes                     |
|-------------|----------|---------------------------|
| id          | Int      | PK, auto-increment        |
| name        | String   | e.g. "Facebook Q1 2026"   |
| source      | String   | "facebook", "google", "referral" |
| createdAt   | DateTime | default: now()            |

### Driver

| Column          | Type     | Notes                                |
|-----------------|----------|--------------------------------------|
| id              | Int      | PK, auto-increment                   |
| fullName        | String   | max 200 chars                        |
| email           | String   | max 255 chars                        |
| phone           | String   | max 30 chars                         |
| licenseNumber   | String   | max 50 chars                         |
| licenseState    | String   | max 50 chars                         |
| campaignId      | Int      | FK → Campaign.id                     |
| createdAt       | DateTime | default: now()                       |

**Constraints**:
- `@@unique([email, campaignId])` — prevents duplicate sign-ups within the same campaign.
- `@@index([campaignId])` — optimizes campaign-based aggregation queries on the dashboard.

### Vehicle

| Column           | Type     | Notes                        |
|------------------|----------|------------------------------|
| id               | Int      | PK, auto-increment           |
| driverId         | Int      | FK → Driver.id, CASCADE      |
| make             | String   | max 50 chars                 |
| model            | String   | max 50 chars                 |
| year             | Int      | 1900–current year + 1        |
| insurancePolicy  | String   | max 100 chars                |
| insuranceExpiry  | DateTime | must be a future date        |
| createdAt        | DateTime | default: now()               |

**Key decisions**:
- A `Driver` row itself represents a sign-up. No separate `Signup` table needed.
- "Completed sign-up" = driver has ≥1 vehicle where `insuranceExpiry > now()`.
- Campaigns are pre-seeded via `prisma/seed.ts` (3 sample campaigns). No admin UI.
- **Performance indexes**: `@@index([campaignId])` on Driver and `@@index([driverId])` on Vehicle optimize dashboard aggregation queries at zero cost.

---

## 2. Project Structure

```
prisma/
  schema.prisma
  seed.ts
src/
  lib/
    prisma.ts                          # Singleton PrismaClient
    validators/
      driver.ts                        # Zod schemas for sign-up
      vehicle.ts                       # Zod schemas for vehicle registration
      campaign.ts                      # Zod schemas for query params
    campaign-queries.ts                # Reusable aggregation logic
  app/
    layout.tsx                         # Root layout (Server Component)
    page.tsx                           # Redirect to /dashboard
    globals.css
    api/
      drivers/route.ts                 # POST /api/drivers
      vehicles/route.ts                # POST /api/vehicles
      campaigns/route.ts               # GET /api/campaigns
    signup/
      page.tsx                         # Server Component: reads ?ref=
      _components/SignUpForm.tsx       # Client Component
    vehicle-registration/
      page.tsx                         # Server Component: reads ?driverId=
      _components/VehicleRegistrationForm.tsx  # Client Component
    dashboard/
      page.tsx                         # Server Component: fetches stats
      _components/
        CampaignTable.tsx              # Client Component
        DateRangeFilter.tsx            # Client Component
        SignupChart.tsx                # Client Component
tests/
  setup.ts
  unit/
    validators.test.ts
    api-drivers.test.ts
    api-vehicles.test.ts
    api-campaigns.test.ts
  integration/
    signup-flow.test.ts
    dashboard.test.ts
SETUP.md
DECISIONS.md
PROMPTS.md
```

---

## 3. API Routes

### `POST /api/drivers`

Create a driver (sign-up).

- **Request body**: `{ fullName, email, phone, licenseNumber, licenseState, campaignId }`
- **Validation**: Zod schema (`createDriverSchema`)
- **Responses**:
  - `201` — Driver created, returns `{ id, ...driver }`
  - `404` — Campaign not found
  - `409` — Duplicate email + campaignId
  - `422` — Validation error

### `POST /api/vehicles`

Register a vehicle for a driver.

- **Request body**: `{ driverId, make, model, year, insurancePolicy, insuranceExpiry }`
- **Validation**: Zod schema (`createVehicleSchema`)
- **Responses**:
  - `201` — Vehicle created
  - `404` — Driver not found
  - `422` — Validation error

### `GET /api/campaigns?startDate=...&endDate=...`

Retrieve campaign analytics.

- **Query params**: Optional `startDate` and `endDate` (ISO date strings, `startDate <= endDate`)
- **Response**: Array of campaign objects:
  ```json
  {
    "id": 1,
    "name": "Facebook Q1",
    "source": "facebook",
    "totalSignups": 42,
    "completedSignups": 28,
    "conversionRate": 0.667,
    "signupsOverTime": [
      { "date": "2026-04-01", "count": 5 },
      { "date": "2026-04-02", "count": 3 }
    ]
  }
  ```
- **Completed signups**: Driver has ≥1 vehicle with `insuranceExpiry > now()`.
- **signupsOverTime**: Uses `$queryRaw` with SQLite `strftime('%Y-%m-%d', createdAt)` for date grouping (justified raw SQL per `.clauderules`).
- **Dashboard exception**: The dashboard Server Component can call `getCampaignsWithStats()` directly from `lib/campaign-queries.ts`. Both the API route and the page share the same query logic.
- **Phase 2 performance note**: Under high concurrency, replace real-time aggregation with a `CampaignDailySnapshot` table populated by a background cron job. The dashboard would then read pre-computed snapshots instead of running live queries. For MVP, real-time queries with proper indexes are sufficient.

---

## 4. Component Architecture

### Sign-Up Page (`/signup?ref=<campaignId>`)

- **`signup/page.tsx`** (Server): Reads `?ref=` from search params, validates campaign exists, passes `campaignId` to client form. Shows error if campaign is invalid.
- **`signup/_components/SignUpForm.tsx`** (Client): `react-hook-form` + `@hookform/resolvers/zod`. Fields: fullName, email, phone, licenseNumber, licenseState. Hidden `campaignId`. On success → redirect to `/vehicle-registration?driverId=<id>`.
- **Mobile-first**: Single column layout, large touch targets, full-width inputs.

### Vehicle Registration Page (`/vehicle-registration?driverId=<id>`)

- **`vehicle-registration/page.tsx`** (Server): Reads `?driverId=` from search params. Validates driver exists. Redirects to `/signup` if missing or invalid.
- **`vehicle-registration/_components/VehicleRegistrationForm.tsx`** (Client): `useFieldArray` for multiple vehicles. Each entry: make, model, year, insurancePolicy, insuranceExpiry. "Add Another Vehicle" button. On success → redirect to `/dashboard`.

### Dashboard Page (`/dashboard`)

- **`dashboard/page.tsx`** (Server): Fetches campaign stats from Prisma using `getCampaignsWithStats()`. Reads optional date range from search params.
- **`dashboard/_components/CampaignTable.tsx`** (Client): shadcn `Table`. Columns: Campaign Name, Source, Total, Completed, Conversion Rate. Client-side sortable.
- **`dashboard/_components/DateRangeFilter.tsx`** (Client): shadcn `Popover` + `Calendar`. On apply → `router.push` with query params → server re-render.
- **`dashboard/_components/SignupChart.tsx`** (Client): Recharts `BarChart` showing sign-ups per day.

---

## 5. Implementation Phases

### Phase 1: Project Scaffolding (~30 min)

1. Initialize Next.js: `pnpm create next-app@latest . --typescript --tailwind --eslint --app --src-dir --no-import-alias`
2. Initialize shadcn/ui: `pnpm dlx shadcn@latest init` (New York style, Zinc color, CSS variables)
3. Install dependencies:
   ```bash
   pnpm add @prisma/client zod react-hook-form @hookform/resolvers date-fns recharts
   pnpm add -D prisma vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event tsx
   ```
4. Initialize Prisma: `pnpm prisma init --datasource-provider sqlite`
5. Write `prisma/schema.prisma` with Campaign, Driver, Vehicle models
6. Run `pnpm prisma migrate dev --name init`
7. Create `prisma/seed.ts` with 3 sample campaigns. Add `"prisma": { "seed": "npx tsx prisma/seed.ts" }` to `package.json`
8. Create `src/lib/prisma.ts` (singleton pattern)

**Commit**: "Scaffold Next.js project with Prisma, shadcn/ui, and core dependencies"

### Phase 2: Zod Validators + API Routes (~60 min)

1. Create `src/lib/validators/driver.ts` — `createDriverSchema`
2. Create `src/lib/validators/vehicle.ts` — `createVehicleSchema`
3. Create `src/lib/validators/campaign.ts` — `campaignQuerySchema`
4. Create `src/app/api/drivers/route.ts` — POST handler
5. Create `src/app/api/vehicles/route.ts` — POST handler
6. Create `src/lib/campaign-queries.ts` — `getCampaignsWithStats()` with aggregation logic
7. Create `src/app/api/campaigns/route.ts` — GET handler

**Commit**: "Add Zod validators and RESTful API routes for drivers, vehicles, and campaigns"

### Phase 3: Sign-Up Form UI (~60 min)

1. Install shadcn components: `pnpm dlx shadcn@latest add button input label card form toast`
2. Create `src/app/signup/page.tsx` (Server Component)
3. Create `src/app/signup/_components/SignUpForm.tsx` (Client Component)
4. Style for mobile-first (full-width, stacked layout, adequate padding)
5. Update root layout with mobile viewport and base styling

**Commit**: "Implement driver sign-up form with mobile-first design"

### Phase 4: Vehicle Registration UI (~45 min)

1. Create `src/app/vehicle-registration/page.tsx` (Server Component)
2. Create `src/app/vehicle-registration/_components/VehicleRegistrationForm.tsx` (Client Component with `useFieldArray`)
3. Handle partial failures with toast messages

**Commit**: "Implement vehicle registration with multi-vehicle support"

### Phase 5: Campaign Dashboard UI (~60 min)

1. Install shadcn components: `pnpm dlx shadcn@latest add table popover calendar badge separator`
2. Create `src/app/dashboard/page.tsx` (Server Component)
3. Create `src/app/dashboard/_components/CampaignTable.tsx` (Client Component)
4. Create `src/app/dashboard/_components/DateRangeFilter.tsx` (Client Component)
5. Create `src/app/dashboard/_components/SignupChart.tsx` (Client Component)
6. Update `src/app/page.tsx` to redirect to `/dashboard`

**Commit**: "Implement campaign dashboard with date filtering and sign-up charts"

### Phase 6: Testing (~60–90 min)

1. Configure Vitest: `vitest.config.ts` with `@vitejs/plugin-react`, `jsdom`, path aliases
2. Create `tests/setup.ts` extending `@testing-library/jest-dom`
3. Write unit tests:
   - `tests/unit/validators.test.ts` — Zod schema edge cases
   - `tests/unit/api-drivers.test.ts` — Mocked Prisma, test 201/404/409/422
   - `tests/unit/api-vehicles.test.ts` — Mocked Prisma, test 201/404/422
   - `tests/unit/api-campaigns.test.ts` — Mocked Prisma, test response shape and date filtering
4. Write integration tests (real SQLite):
   - `tests/integration/signup-flow.test.ts` — Full sign-up → vehicle → verify stats
   - `tests/integration/dashboard.test.ts` — Seed data → verify aggregation correctness
5. Add `"test": "vitest run"` and `"test:watch": "vitest"` to `package.json`

**Commit**: "Add unit and integration tests for validators, API routes, and data flows"

### Phase 7: Documentation (~30 min)

1. Create `SETUP.md` — single-command setup instructions
2. Create `DECISIONS.md` — architectural decisions and trade-offs
3. Create `PROMPTS.md` — AI prompts used and responses received
4. Run full test suite: `pnpm test`
5. Manual smoke test: sign-up → vehicle → dashboard

**Commit**: "Add documentation and finalize MVP"

---

## 6. Testing Strategy

### Unit Tests (fast, mocked Prisma)

| Test File | What It Tests | Key Assertions |
|-----------|--------------|----------------|
| `validators.test.ts` | Zod schemas reject bad data | Missing fields, invalid email, phone too short, year out of range, past insurance date, startDate > endDate |
| `api-drivers.test.ts` | POST /api/drivers | 201 success, 409 duplicate, 404 bad campaign, 422 validation |
| `api-vehicles.test.ts` | POST /api/vehicles | 201 success, 404 bad driver, 422 validation |
| `api-campaigns.test.ts` | GET /api/campaigns | Correct shape, date filter works, conversion rate math |

### Integration Tests (real SQLite)

| Test File | What It Tests | Key Assertions |
|-----------|--------------|----------------|
| `signup-flow.test.ts` | Full sign-up → vehicle flow | Driver created with campaignId, vehicle linked, duplicate returns 409 |
| `dashboard.test.ts` | Campaign aggregation | Total count matches, completed only counts valid insurance, conversion rate correct |

### Approach

- **Unit tests**: Use `vi.mock('@/lib/prisma')` to mock Prisma client. Fast, no database.
- **Integration tests**: Test-specific SQLite file via `DATABASE_URL` env override. Run migrations before tests, clean up after each with `deleteMany()`.

---

## 7. Verification Checklist

- [x] `pnpm install` succeeds
- [x] `pnpm prisma migrate dev` runs cleanly
- [x] `pnpm prisma db seed` creates 3 campaigns & many drivers.
- [x] `pnpm dev` starts without errors at `http://localhost:3000`
- [x] `pnpm test` passes all tests (zero failures)
- [x] `/signup?ref=1` renders the form with campaign context
- [x] Submitting the form creates a driver record
- [x] After sign-up, redirect to `/vehicle-registration` works
- [x] Adding a vehicle creates a vehicle record linked to the driver
- [x] `/dashboard` shows seeded campaigns with correct stats
- [x] Date range filter scopes the dashboard data
- [x] Sign-ups over time chart renders
- [x] No `any` types in codebase
- [x] Mobile viewport renders sign-up form correctly
- [x] `SETUP.md`, `DECISIONS.md`, `PROMPTS.md` exist and are complete

---

## 8. Risk Areas

| Risk | Mitigation |
|------|-----------|
| `signupsOverTime` requires date grouping not natively supported by Prisma on SQLite | Use `$queryRaw` with SQLite `strftime` — justified raw SQL per rules |
| Dashboard real-time aggregation under high concurrency (Phase 2) | Phase 1: add `@@index` on `campaignId` and `driverId`. Phase 2: replace with `CampaignDailySnapshot` table + cron job |
| shadcn date range picker complexity | Use `date-picker-with-range` pattern from shadcn registry |
| Vitest mocking Prisma can be tricky | Use `vi.mock('@/lib/prisma')` pattern, test setup carefully |
| Time budget overrun | Dashboard chart is lowest priority. Ship table-only if behind, note trade-off in DECISIONS.md |
