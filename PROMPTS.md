# AI Workflow & Prompts

**Environment:** Ubuntu 24, Claude Code (CLI Agent), Gemini Web (for architectural brainstorming)
**Workflow Strategy:** Step-by-step execution with strict context management (`/clear`) to prevent AI hallucination, paired with manual architectural overrides.

---

### Phase 0: Architecture & Planning

**Prompt:**
> Hello, The project requirement document describes a driver onboarding flow and campaign dashboard. For this MVP, I plan to use Next.js + Tailwind + shadcn/ui + Prisma + SQLite. Core constraint: adhere to `.clauderules`. Please design a step-by-step implementation and testing plan. Save it as `doc/plan.md` in English.

*AI generated the plan. I reviewed it and found areas for architectural improvement.*

**Prompt (Architectural Override):**
> Let's discuss two points regarding the plan:
> 1. You mentioned setting the driver ID in a cookie after successful sign-up and redirecting to the vehicle registration page. I think URL parameters (`?driver_id=...`) are a more elegant and robust MVP solution.
> 2. Regarding the "real-time calculation" pressure on the Dashboard: In the `GET /api/campaigns` definition, you mentioned real-time aggregation queries. For Phase 2 with high concurrent traffic, I suggest adding optimization indexes, and mentioning the future implementation of materialized views or background cron jobs to cache daily snapshots.

**Prompt:**
> Great, please update the plan, commit the changes, and save the memory file (Claude Code memory).
> `/clear`

---

### Phase 1 & 2: Scaffolding & Backend Setup

**Prompt:**
> Please start implementing Phase 1. 
> commit.
> `/clear`

**Prompt:**
> Please start implementing Phase 2 and verify the API routes.
> commit.
> `/clear`

---

### Phase 3: Frontend Prototyping & Driver Sign-up

*Note: Before diving into React components, I used the AI to generate raw HTML prototypes to nail down the UI/UX layout first.*

**Prompt:**
> The project will use Next.js, Tailwind, and shadcn for the frontend. Please generate prototype pages `driver.html` and `dashboard.html` in the `design` directory based on the project requirements.

**Prompt (UI/UX Refinement):**
> For the `dashboard.html` page: Remove the "Summary cards" section. Move the "Campaign table" to where the Summary cards were. The "Sign-ups over time chart" should display data for the first Campaign by default, and its content should change based on the Campaign row clicked in the table. 
> For the chart, I want to use overlapping daily bar charts representing "Successful Sign-ups" (Green) and "Total Sign-ups" (Blue), overlaid with line charts for "Cumulative Successful Sign-ups" (Green line) and "Cumulative Total Sign-ups" (Blue line).

**Prompt:**
> `/clear`
> The `design` directory contains the design prototypes. Please start implementing Phase 3 using these designs as a reference.

*Bug Encountered: The frontend validation wasn't triggering.*

**Prompt (Debugging Zod v4 compatibility issue):**
> Scheme discussion: Currently, the form doesn't validate input data. Let's use Solution 1: Downgrade to Zod v3 to fix the `@hookform/resolvers` compatibility issue.
> Bug report: I can click the continue button without filling anything (validation isn't working). Also, after filling it out properly and submitting, it doesn't redirect to the vehicle registration page as expected, and no new driver record is added to the database.
> *(Used web search / Google to investigate: Fixed - Zod was not initialized properly in the form resolver).*
> commit.

---

### Phase 4: Vehicle Registration

**Prompt:**
> Please continue implementing Phase 4.
> Please add strict formatting constraints (Zod validation rules) for both driver registration and vehicle registration forms.
> commit.
> `/clear`

---

### Phase 5: Campaign Dashboard

**Prompt:**
> The `design` directory contains the design prototypes. Please start implementing Phase 5.
> UI adjustment: Ensure there is proper spacing between the table and the chart in the prototype. For the MVP scenario (limited data), set a max-height for the Campaigns list, so it scrolls if it overflows.
> commit.
> `/clear`

---

### Phase 6 : Testing

**Prompt:**
> Please continue implementing Phase 6 (Testing).
> commit.

---

### Phase 7: Documentation & Final Polish

**Prompt:**
> Please continue implementing Phase 7 (Documentation).

**Prompt (UX Tweaks & Mock Data Enrichment):**
> All tests passed! Before we finalize:
> 1. To demonstrate a realistic production scenario, please update the seed data to generate around 25 records per day with a 70% completion rate. 
> 2. For testing convenience, please make the logo on the signup page clickable to trigger a campaign selector modal, allowing the evaluator to easily switch between different `campaignID`s.
> commit.