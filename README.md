# MVP in Action for Technical Interviews: Delivering a Full-Stack App in 3 Hours

> A record of a real second-round technical assessment — Architecture First, AI-Driven, Pragmatic Downgrade.

---

## Background

This was a recruitment process for an engineer at a logistics startup. After the first interview, I received a Take-Home technical assessment for the second round. I saw the email in the evening, started immediately, and **completed the entire delivery in about 3 hours**.

The task required building two core functional modules within 4–8 hours:

1. **Driver Onboarding Flow** — Including a personal information form and vehicle registration, mobile-first.
2. **Marketing Campaign Dashboard** — Displaying registration conversion data across channels, supporting date filtering and time-trend charts.

The requirement was clear: **A working MVP + clear decision documentation beats over-engineered code**.

> 📄 The full requirements are summarized above. See [DECISIONS.md](DECISIONS.md) for architectural trade-offs.

![Dashboard](doc/dashboard.png)
![Registration](doc/registration.png)

---

## My Methodology: Architecture First, Setting Boundaries

After receiving the prompt, I didn't jump straight into code generation. Instead, I did three things first:

### 1. Understanding Requirements & Selecting the Tech Stack

The prompt offered high freedom — "Pick whatever you ship fastest with." I chose my most familiar stack:

| Layer | Tech Choice | Reason |
|-------|-------------|--------|
| Framework | Next.js (App Router) | Integrated SSR + API Routes, single-command startup. |
| UI | Tailwind + shadcn/ui | Fast high-quality UI, paves the way for Phase 2 mobile. |
| ORM | Prisma + SQLite | Zero-config database, perfect for MVP needs. |
| Validation | Zod + react-hook-form | End-to-end type safety, instant client-side feedback. |
| Testing | Vitest | Lightweight, fast, native TypeScript support. |

### 2. Designing Architecture, Not Feature Stacking

After having the AI generate an implementation plan, I **reviewed and corrected two key architectural decisions**:

**Decision 1: URL Parameters over Cookies**

The AI's initial plan was to store `driverId` in a cookie after successful registration and then redirect to the vehicle registration page. I rejected this and switched to URL parameters (`?driverId=123`). My reasons:

- Simpler, no server-side cookie management required.
- Works perfectly across tabs.
- Prepares for a Phase 2 React Native client (where cookies aren't native).

**Decision 2: Performance Path for the Dashboard**

The AI proposed real-time aggregation queries for every Dashboard request. I explicitly noted in the plan:

- MVP Phase: Add database indexes (`@@index`), real-time queries are sufficient.
- Phase 2: Introduce a `CampaignDailySnapshot` table + Cron job for pre-calculating daily snapshots.

> This embodies a principle: **MVP doesn't mean technical debt — the architecture can be simple, but it must leave a path for future upgrades.**


### 3. Step-by-Step Implementation & Context Isolation

I broke the project into 7 clear Phases. After each Phase: `commit` → `/clear` (clear AI context) → Start the next phase.

```
Phase 0: Architecture Design & Planning   (~15 min)
Phase 1: Project Scaffolding              (~17 min)  22:59 → 23:16
Phase 2: Validators + API Routes          (~12 min)  23:16 → 23:28
Phase 3: Driver Registration UI           (~69 min)  23:28 → 00:37  ← Stuck on Zod issues
Phase 4: Vehicle Registration UI          (~13 min)  00:37 → 00:50
Phase 5: Marketing Dashboard              (~16 min)  00:50 → 01:06
Phase 6: Testing                          (~19 min)  01:06 → 01:25
Phase 7: Documentation + Data + Cleanup   (~58 min)  01:25 → 02:23
```

> `/clear` is the context clearing command for Claude Code. AI context windows are finite; as the conversation grows, it becomes more prone to hallucinations or repetitive errors. Clearing the context after each Phase ensures the AI works in a clean environment.

---

## The Only Roadblock: Zod v4 Compatibility Issues

In the entire project, only one issue truly stalled me — **Type incompatibility between Zod v4 and `@hookform/resolvers`**.

### Symptoms

Form validation wasn't working at all: the submit button could be clicked without filling any fields, and correctly filled data wouldn't trigger the redirect to the next step.

### AI's Performance

Claude Code tried several fixes but fell into a loop: fixing one type error only to trigger another. This is a classic **AI blind spot regarding library version compatibility** — its training data lacked sufficient ecosystem adaptation info for Zod v4.

### My Decision: Pragmatic Downgrade

After observing the AI loop for a few rounds, I didn't let it continue. I made an immediate judgment:

> **Downgrade to Zod v3.**

Reasons:
1. Time constraints for an MVP far outweigh the need to use the "latest version."
2. Using `as any` to bypass type checks is a worse choice — it breaks end-to-end type safety.
3. Zod v3 is a production-proven, stable version that is fully compatible with `@hookform/resolvers`.

This decision resolved the issue within 5 minutes. **Identifying when an AI is stuck in an unproductive loop is more important than having the AI write "perfect" code.**

---

## Deliverables

### Feature Completeness

| Feature | Status | Description |
|---------|--------|-------------|
| Driver Registration Form | ✅ | Mobile-first, Zod validation, `?ref=` parameter tracking. |
| Vehicle Registration | ✅ | Multi-vehicle support, insurance expiry validation. |
| Marketing Dashboard | ✅ | Table + Stacked Bar Chart + Cumulative Line Chart, date filtering. |
| Single-Command Startup | ✅ | `pnpm install && pnpm dev` |
| Testing | ✅ | Unit tests (mocks) + Integration tests (real SQLite). |
| Documentation | ✅ | SETUP.md · DECISIONS.md · PROMPTS.md |


### Code Scale

- **76 files**, 5,400+ lines.
- **10 Git commits**, documenting the entire development process.
- **0 `any` types** — Strict TypeScript mode throughout.

### Architectural Highlights

```
Campaign (1) ──< Driver (N) ──< Vehicle (N)
```

- **Server Components by Default**: Page-level components are server-rendered; only forms and interactive components are marked as Client Components.
- **API-First**: All business logic goes through REST APIs (`/api/drivers`, `/api/vehicles`, `/api/campaigns`), preparing for Phase 2 React Native reuse.
- **URL-Driven State**: The Dashboard's date filtering uses URL Search Params as the single source of truth, supporting SSR and URL sharing.

---

## AI Workflow: Claude Code + Gemini

### Primary Tool: Claude Code (CLI Agent)

- The workhorse for code generation, refactoring, and test writing.
- Used `/clear` to isolate context per Phase, avoiding context pollution.

### Secondary Tool: Gemini Web

- When Claude Code got stuck on Zod compatibility, I switched to Gemini to search for the root cause.
- Used for architectural brainstorming and solution validation.

### AI Usage Principles

1. **AI is the Executor; I am the Architect** — Design module boundaries and interfaces first, then let the AI fill in the implementation.
2. **Context Isolation** — Clear context after each Phase to prevent the AI from carrying over previous errors.
3. **Identify Unproductive Loops** — When the AI repeatedly modifies the same issue, step out immediately and use human judgment for a pragmatic decision (like a downgrade).
4. **Don't Blindly Trust AI** — Review the AI's architectural suggestions (e.g., Cookies vs. URL parameters) and correct them when necessary.

---

## Key Decisions at a Glance

| # | Decision | Why |
|---|----------|-----|
| 1 | Pass state across pages via URL params | Simple, cross-platform compatible, stateless server. |
| 2 | Single Driver table represents registration | "Registration Complete" = Driver with ≥1 vehicle with valid insurance. No extra table needed. |
| 3 | MVP Real-time Aggregation + Indexes | Sufficient for current scale; documented Phase 2 upgrade path. |
| 4 | Server Components First | Reduces client-side JS bundle, direct server-side data access. |
| 5 | Zod v3 Downgrade | Type safety > Latest version, Stability > Bypassing compiler. |
| 6 | Tailwind/shadcn as UI Bridge | Shared design tokens with React Native (via NativeWind). |

> 📄 Full decisions document: [DECISIONS.md](../DECISIONS.md)

---

## What This Project Represents

### As an Engineer in the AI Era

This project wasn't "written by AI" — **AI was the tool; the architecture and decisions were human**.

- Tech selection, module boundaries, and interface design were completed before writing the first line of code.
- When the AI got stuck, it was human judgment that decided on a downgrade rather than infinite retries.
- Every architectural decision has a clear "Why" and a "How to upgrade in Phase 2."

### As an Efficiency-Driven Developer

Completing a full-stack app with three pages, three APIs, full testing, and documentation in 3 hours. This wasn't because of "fast typing," but because of:

1. **Architecture First** — Knowing the destination before starting, avoiding detours.
2. **Clear Boundaries** — Defined responsibilities for each module allowed the AI to execute efficiently.
3. **Pragmatic Trade-offs** — An MVP is an MVP; perfection is the enemy of delivery.

---

## Git Commit Timeline

The complete development journey is recorded in the Git repository, with each commit serving as a Phase milestone:

```
22:59  ● Architecture Design & Implementation Plan
23:16  ● Project Scaffolding (Next.js + Prisma + shadcn/ui)
23:28  ● Zod Validators + RESTful API Routes
00:37  ● Driver Registration Form (Mobile-First)    ← Zod v4→v3 downgrade here
00:50  ● Vehicle Registration (Multi-vehicle support)
01:06  ● Marketing Dashboard (Table + Charts + Date Filtering)
01:25  ● Unit Tests + Integration Tests
02:10  ● Documentation + Seed Data + Cleanup
02:23  ● Final Fixes & Submission
```
![git log](doc/git.png)


---

## About Me

**Abel Chen** — Product Architect | Rapidly building 0 to 1 with AI

20+ years of cross-industry experience spanning product sales, corporate management, and full-stack development. In the AI era, the value of this combined experience is amplified — AI can help anyone write code, but it can't help everyone understand business, read customers, design architecture, and deliver products.

- 🔗 [abelchen.dev](https://abelchen.dev)
- 🔗 [GitHub](https://github.com/abo-chen)

> **In the age of AI-written code, what's truly scarce is: knowing what to build, who to build it for, and how to architect a system that actually works.**
