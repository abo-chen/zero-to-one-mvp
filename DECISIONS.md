# Architecture Decisions

## 1. URL params over cookies for cross-page state

**Decision:** Driver ID and campaign ID are passed via URL query parameters (`?ref=`, `?driverId=`) rather than cookies.

**Why:** Simpler, no server-side cookie management, works across browser tabs, and aligns with the Phase 2 goal of a React Native client where cookies don't apply natively.

## 2. Single Driver table (no separate Signup)

**Decision:** A `Driver` row itself represents a registration. No separate `Signup` entity.

**Why:** Simplicity. "Completed registration" is derived: driver has ≥1 vehicle with valid insurance. No extra table or state field needed.

## 3. Real-time aggregation for dashboard (MVP)

**Decision:** Dashboard computes stats on-the-fly via Prisma queries with `@@index` on `campaignId` and `driverId`.

**Why:** Sufficient for MVP scale. The plan acknowledges this won't scale under high concurrency and documents the Phase 2 migration path: `CampaignDailySnapshot` table + cron job.

## 4. Server Components by default, Client only when needed

**Decision:** Pages are Server Components. Only forms and interactive widgets (`SignUpForm`, `VehicleRegistrationForm`, `CampaignTable`, `DateRangeFilter`, `SignupChart`) are Client Components.

**Why:** Reduces client JS bundle, enables direct DB access from pages, and follows Next.js App Router best practices.

## 5. API-first (REST routes behind UI)

**Decision:** All business logic flows through `app/api/` routes. Pages call these routes (or share query functions).

**Why:** Prepares for Phase 2 React Native client, which will consume the same API endpoints.

## 6. Prisma with libsql adapter

**Decision:** Uses `@prisma/adapter-libsql` for SQLite access instead of the default Prisma SQLite driver.

**Why:** libsql provides better concurrent access and is compatible with Turso for future cloud deployment.

## 7. Mock-based unit tests, real-DB integration tests

**Decision:** Unit tests mock `@/lib/prisma`. Integration tests use a temporary SQLite file with real migrations.

**Why:** Unit tests run fast without DB setup. Integration tests validate actual query behavior including constraints, cascades, and aggregation logic.

## 8. Strict Type Safety over Bleeding Edge (Zod Versioning)

**Decision:** Downgraded Zod from `v4` to `v3` (`zod@3`) for the form validation schemas.

**Why:** During implementation, I encountered type incompatibility between Zod v4 and `@hookform/resolvers`. Rather than using `as any` to bypass the TypeScript compiler (a bad practice that compromises end-to-end type safety), I downgraded to the highly stable v3. This ensures 100% type safety from the Client Form to the Server API and provides instant UI feedback without network roundtrips.

## 9. URL-Driven State for Dashboard Filters

**Decision:** The dashboard Date Range filter uses URL Search Parameters (`?start=...&end=...`) as the Single Source of Truth, rather than React `useState`.

**Why:** This approach plays perfectly with Next.js Server Components. It allows the server to fetch the exact filtered data during SSR (eliminating client-side loading spinners) and enables growth team members to share exact dashboard views with each other simply by copying the URL.

## 10. Tailwind as a bridge to React Native (Phase 2 UI)

**Decision:** Chosen `shadcn/ui` (which relies purely on Tailwind CSS utility classes) for the Web MVP instead of a heavy component library.

**Why:** Beyond speed and accessibility, this was a strategic choice for mobile. When we build the Expo app in Phase 2, we can adopt libraries like `React Native Reusables` or `NativeWind`, which share the exact same Tailwind design tokens. This allows us to reuse our styling architecture almost 1:1 across Web, iOS, and Android.