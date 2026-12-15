# Prompt R — Review of what's already built

Run on 2026-12-15, against commit `3001f73` (plus this report, CLAUDE.md and docs/BUILD-PLAN.md).
No application code was changed. Fictional data only, on a throwaway local database.

**The short answer to decision #8 ("What did Claude Code already build, and on what stack?"):**
a working, single-brokerage back office for **sales and (gated) leases**. It covers deal intake, documents and review,
trust ledger and three-way reconciliation, bank-file matching, closing and commission statements, payouts as records only,
TRESA and FINTRAC checks, RECO filing support, a Lone Wolf importer, and an automatic deal check.
The stack is **Fastify + Prisma + PostgreSQL 16 + React/Vite + Tailwind**, not Next.js/Supabase/Vercel.
Its biggest gaps against the plan: **multi-brokerage (tenants)**, **pre-construction**, the **guided FINTRAC ID flow**, **invoices and monthly agent billing**,
a **mobile agent portal**, **reminders by SMS/email/push**, **SkySlope**, **Ask Akbar**, and a **full in-app general ledger**.

---

## 1. Inventory

**Folders**

| Folder | What it is |
|---|---|
| `backend/` | API: Fastify 5.12.8, Prisma 6.19.3, Node 22 (runs TypeScript directly). About 13,700 lines in `src/`; 32 test files |
| `frontend/` | Web app: React 18.3, Vite 7.3, Tailwind 4, React Router. About 7,800 lines |
| `brokerage-db/` | `schema.prisma` (76 tables, 44 enums) + 26 SQL migrations (`001`–`025`, 129 database triggers) + `migrate.sh` |
| `commission-engine/` | Pure commission maths, shared by the backend |
| `migration/` | Lone Wolf CSV importer (Python) + 48 tests |
| `e2e/` | Playwright browser journey (14 files) |
| `ops/` | Backup/restore, nginx, Docker smoke test, staging rehearsal, env examples |
| `docs/` | 25 documents (architecture, requirements matrix, pilot scope, launch checklist…) + screenshots |
| `zareh-agent.html` (root) | Unrelated standalone page ("Zareh Homes — AI Agent"), uploaded through GitHub; not part of the app |

**Database tables (76):** users/sessions/credentials/auth tokens; listings, transactions (deals), deal agents, parties, offers + offer events,
conditions + condition events, amendments, terminations; document types/slots/files/reviews; trust accounts, ledger, holds, reconciliations,
incidents, unclaimed funds; operating accounts; bank statements/lines/matches/verifications; commission plans/versions/fees/templates,
closing statements, payables, agent payouts, commission receipts/reversals, payout events, agent recoveries, adjustments; trade record sheets +
corrections; TRESA disclosures, seller offer directions, representation agreements; FINTRAC determinations, receipt-of-funds records, reports,
compliance program; RECO filing years/inputs/submissions; privacy breaches, retention rules, legal holds; agent profiles; registration reminders;
email outbox; notifications; audit log; broker of record designations; financial policy decisions; broker reviews; sales tax rates; holidays.

**API:** about 150 routes under `/api/…` (deals 35, trust 22, auth 11, users 9, bank 8, reco 5, fintrac 5, and smaller groups).

**Screens (web app routes):** `/` home, `/deals`, `/deals/new`, `/deals/:id/:tab` (overview, documents, offers, compliance, trade record, trust, closing),
trade record print, `/pipeline`, `/compliance/:tab` (review queue, deal check), `/approvals`, `/bank` (+ funds, reconciliations, statements),
`/trust/:tab` (+ incidents), `/oversight/me|broker|accounting`, `/admin/:tab`, `/account`.

**External services:** none connected. SMTP email (outbox, internal recipients only); optional QuickBooks/Xero *read* adapter (off);
no bank connection, no SkySlope, no SMS, no AI service.

**Environment variables:** `DATABASE_URL`, `APP_DB_PASSWORD`, `POSTGRES_PASSWORD`, `APP_ORIGINS`, `COOKIE_SECURE`, `TRUST_PROXY`,
`FIELD_ENCRYPTION_KEY`, `FILE_ENCRYPTION_KEY`, `UPLOAD_DIR`, `SMTP_URL`, `EMAIL_FROM`, `BREACHED_PASSWORD_CHECK`, `ALLOW_DEV_AUTH_HEADER` (dev only),
`BROKERAGE_LEGAL_NAME`, `BROKERAGE_ADDRESS`, `BROKERAGE_PHONE`, `BROKERAGE_EMAIL`, `BROKERAGE_HST_NUMBER`, `BROKERAGE_RECO_REGISTRATION`,
`BROKER_OF_RECORD`, `ACCOUNTING_PROVIDER`, `ACCOUNTING_ACCOUNT_MAP`, `NODE_ENV`, `HOST`, `PORT`.
Brokerage identity lives in environment variables, not a per-brokerage settings table.

**What runs (real output, 2026-12-15)**

| Check | Result |
|---|---|
| Migrations from scratch, then re-run | `Applied 26 migration(s).` then `Up to date.` |
| Prisma schema vs migrated database | `-- This is an empty migration.` (they match) |
| Backend typecheck | clean (`tsc --noEmit`, exit 0) |
| Backend tests | `# tests 223 … # pass 222 # fail 1` |
| Commission engine tests | `# tests 6 # pass 6` |
| Frontend typecheck / tests / build | clean / `Tests 25 passed (25)` / `✓ built in 1.40s` (454 kB JS) |
| Lone Wolf importer tests | `48 passed in 3.11s` |
| Browser (e2e) suite | `46 passed, 1 skipped` on the journey used for this review; the full run including the handover file: `47 passed (1.1m), 1 skipped` |
| Backend `npm audit --audit-level=high` | **fails: 3 high** (`effect` ReDoS advisory, pulled in by `prisma` ≥ 6.13 tooling; dev-time CLI, not the runtime client). CI's audit step will now go red |
| Lint | no lint script exists (backend or frontend) |

**The one failing test:** `people.int.test.ts` "profile: start date, RECO expiry…" expected `daysLeft: 60, status: OK`, got `daysLeft: 24, status: EXPIRING`.
The test pins "today" to 2026-11-09, but the people list counts days to RECO expiry from the real clock. It passed in CI last month and started failing as the calendar moved.
In production both clocks are the same, so this is a test-clock mismatch, not a wrong reminder. It still needs fixing (pass the injected date through), not a test edit.

---

## 2. Spec gap table

Status: **done** / **partly** / **missing** / **built differently**.

| Feature | Status | Where | What's missing |
|---|---|---|---|
| Multi-brokerage (tenants), per-brokerage settings | **missing** | `server.ts` env vars, `closing/cda-template.ts` | No `brokerage_id` on any table, no settings table. One brokerage per install. Identity, fee schedule, logo and colours aren't stored as data |
| Roles | **built differently** | `UserRole` enum | Has ADMIN, MANAGING_BROKER, COMPLIANCE_ADMIN, AGENT. Missing platform_admin, office_admin, bookkeeper as separate roles |
| Deal intake (agent submit) | **partly** | `/deals/new`, `NewDeal.tsx`, `compliance/routes.ts` | Works for sale and lease. No drafts, no pre-con type, no phone-camera or HEIC upload flow. Long single form |
| Required documents by deal type | **done** | `DocumentType`, `DocumentSlot` (004) | Fixed in migrations, not editable per brokerage in settings |
| Office review queue | **partly** | `/compliance` (documents to review, deal check) | Filters by status/agent/close date are missing. No side-by-side viewer with findings |
| Readiness score | **missing** | — | The deal check gives "8 to fix, 4 to check", not a % score |
| Accept/reject a document with a note | **done** | `DocumentReview`, review routes | Rejection notifies in-app. It does **not** create a task or email the agent |
| Trade record sheet | **done** | `deals/trade-record.ts`, Trade record tab, print view | Number format is `2026-0009`, not `KW-2026-0142` |
| Commission + HST maths, line by line | **built differently** | `commission-engine/`, `closing/calculate.ts` | Uses agent commission plans (split, cap, fees). Kingsway's flat $399 / $125 / $299 fee model isn't configured. Pre-con instalments aren't supported (held for the accountant sheet) |
| Invoices (PDF, email, draft→sent→paid) | **built differently** | CDA (`closing/cda-template.ts`), `CommissionReceipt` | A CDA to the lawyer and receipt tracking exist. No invoice PDF, no emailing from the app, no reminders |
| Banking: three accounts kept separate | **done** | `TrustAccount` kinds, `OperatingAccount`, bank pages | — |
| Bank file import + suggested matches | **partly** | `bank/service.ts` (CSV + auto-match) | CSV only (no OFX/QFX, no TD preset), no confidence score shown, matching rules aren't editable. Split-across-trades: not seen |
| Matching never moves money | **done** | bank service, trust triggers | Matches are records only |
| Payout approval (bookkeeper prepares, broker approves) | **done** | `/approvals`, payout events | Records only; payments happen in the bank portal |
| Trust reconciliation report | **done** | `TrustReconciliation`, `/bank/reconciliations` | Three-way, signed by the broker |
| FINTRAC guided ID flow (one question per screen) | **missing** | `TransactionParty.fintracIdMethod`, FINTRAC tab | Only the method and the verified date are stored, plus an uploaded record. No step-by-step flow, no hand-the-phone or secure link, no ID number/expiry fields |
| FINTRAC checks (PEP/HIO, third party, beneficial ownership, receipt of funds, reports, program) | **done** | `obligations/fintrac.ts`, `FintracDetermination`, `ReceiptOfFundsRecord`, `FintracReport` | — |
| FINTRAC retention setting | **partly** | `RetentionRule`, `LegalHold` | Rules exist. A "5 years after close" setting per brokerage isn't exposed |
| Agent onboarding checklist + e-sign | **partly** | `AgentProfile` (023), Admin → People | Profile (start date, RECO and E&O expiry, address, DOB, banking, encrypted). No checklist template, no agreements, no e-signature, no headshot |
| Monthly agent billing ($149 + HST), statements | **missing** | — | Fees are per-deal deductions only. No recurring billing, no statement |
| RECO / insurance expiry reminders | **done** | `people/reminders.ts`, `RegistrationReminder` | Email via the outbox (SMTP must be set) |
| Agent portal (mobile PWA: Today, Deals, +, Tasks, Inbox) | **missing** | `/` "Your business", `/oversight/me` | Responsive web, not a PWA. No bottom nav, tasks or inbox, no "what I owe today" list. Home shows YTD money, not to-dos |
| Deal lifecycle: sale, seller/buyer/both | **done** | `DealSide` LISTING/BUYER/DUAL, `deals/lifecycle.ts` | — |
| Lease: landlord/tenant | **partly** | sides LANDLORD/TENANT (018), gated by `LEASE_SETTLEMENT` (019) | Lease money steps are off until counsel signs off |
| Lease: both sides | **missing** | — | `DUAL` means a sale with both sides. No lease both-sides value |
| Same agent both sides vs two agents | **done** | `TransactionAgent` + `DealAgentSide` (021, 022), `obligations/tresa.ts` | The mixed BOTH + single-side case stays disabled pending counsel (your standing instruction) |
| Stages + checklist per TYPE × SIDE × REPRESENTATION | **partly** | statuses CONDITIONAL/FIRM/CLOSED/COLLAPSED/CANCELLED; offers; deal check | No pre-offer or offer-prep stages, no per-item owner/due date/status checklist, no editable templates |
| Paperwork reminders | **partly** | deal check (`deals/check.ts`), obligations | Shown on screen. No scheduled job, no reminder ladder, no SMS/push, no daily digest |
| Clause / condition / amendment tracking | **done** | `DealCondition` + events, `DealAmendment`, `DealTermination` | Amendments cover price, close date, deposit amount and due date with old/new values. No reading of clauses from PDFs |
| Automatic reading of uploaded PDFs (AI extraction) | **missing** | — | The deal check uses typed-in data, not the documents |
| Lawyer + deposit info | **partly** | parties SELLER_LAWYER/BUYER_LAWYER; deposit fields | One deposit per deal (see §3). No lawyer-info request to send |
| Broker sign-offs | **partly** | trade record sign (`trade-record.ts`), `BrokerReview` (025), reconciliation sign | No single phone sign-off queue, no signature pad, no "acknowledge UNSURE" step. The trade record is signed from each deal's tab, not from `/approvals` |
| Mutual releases | **partly** | `DealTermination` (MUTUAL_RELEASE), terminate button | Records the termination and document. No prepared release, no signature tracking, no deposit-dispute block flow |
| SkySlope sync | **missing** | — | — |
| Agent sign-up and rollout | **partly** | invite links, password + two-factor (`/admin`) | No bulk CSV invite, no setup wizard or tour, no Google/Microsoft or magic-link sign-in, no adoption dashboard |
| Ask Akbar | **missing** | — | — |
| Full double-entry bookkeeping | **built differently** | `accounting/journal.ts` (export to QuickBooks/Xero mapping), trust ledger | A trust ledger plus a journal export for the accountant's system. No in-app general ledger, expenses, P&L, balance sheet or month-end lock |
| Lone Wolf migration | **partly** | `migration/lonewolf_migrate.py` (48 tests) | Importer exists. No in-app mapping screen, tie-out report, parallel run or archive. No live Lone Wolf records imported (needs your separate OK) |
| Office admin's single work queue | **partly** | `/compliance`, `/approvals`, deal check queue | Split across three screens. No email inbox, no expenses queue, no weekly summary |
| Marketing site | **missing** | — | (Later in the plan) |

## 3. Data model review

| Can the schema represent… | Answer | Where it can't |
|---|---|---|
| Two agents from our brokerage on one deal | **Yes** | `TransactionAgent` rows with `side` LISTING/BUYER; split per side (`listingSideGci`, `buyerSideGci`) |
| One agent on both sides | **Yes** | `side = DUAL`, agent side `BOTH`, consents in `TresaDisclosure` |
| A lease with first + last month's deposit | **No** | One `depositAmount` / `depositDueDate` / `depositStatus` per deal. Two deposit lines can't be tracked separately (the trust ledger can hold two receipts, but the deal has one expected amount) |
| Multiple deposits (e.g. pre-con schedule) | **No** | Same single-deposit fields. No `deposits` table |
| Amendments that change date or price, with history | **Yes** | `DealAmendment` (field, oldValue, newValue, effective date, document, who). Limited to price, close date, deposit amount, deposit due date, OTHER |
| Conditions waived / fulfilled / expired | **Partly** | `ConditionOutcome` = FULFILLED, WAIVED, EXTENDED, FAILED. "Expired" isn't a stored state (an open condition past its deadline is shown as late) |
| Lawyers for both sides | **Yes (sales)** | `SELLER_LAWYER`, `BUYER_LAWYER` party roles. No landlord/tenant lawyer roles |
| Multiple brokerages (tenants) | **No** | No brokerage table or `brokerage_id` anywhere. Every table, unique number sequence and setting assumes one brokerage |
| Pre-construction deal type | **No** | `PRE_CONSTRUCTION` exists only as a property type and `BUILDER` deposit holder. No deal type, instalments or builder invoices |
| Lease both sides | **No** | `DUAL` is sale-only |
| Commercial | Not needed now | Decision #7: later |

## 4. Security and privacy

**What I actually tried (live API, session cookies, 2026-12-15).** A second agent (`agent2`) tried to reach agent 1's new deal:

| Attempt | Result |
|---|---|
| Read the deal, its documents, its deal check, its trade record | **403** each |
| Read the office deal-check queue, approvals queue, trust accounts | **403** each |
| Same deal read with spoofed `x-user-id` / `x-user-role: ADMIN` headers | **403** (headers ignored) |
| Is agent 1's deal in agent 2's deal list? | **No** |
| Add a party to agent 1's deal without a CSRF token | **403** |
| …with a valid token but a malformed body | 400 (validation runs before the access check; nothing is revealed) |
| Staff list `/api/users` | **200**, but agents get names and roles only (to pick a co-agent), no emails, phones or registration |
| Any API call with no session | **401** |

Another brokerage's data: **can't be tested**, because there is only one brokerage per install.

| Area | Finding |
|---|---|
| Row-level security | **No PostgreSQL RLS on any table** (all 76). Isolation is enforced in the API (`assertDealAccess`, role checks), and the app connects as a restricted login that can't alter schema. Plus 129 database triggers guard money and records. The plan asks for RLS on every table; that's a must-do before multi-brokerage |
| Agent-to-agent isolation | Holds (above), and is covered by `access.int.test.ts` and e2e `03-permissions` |
| File storage | Files are encrypted at rest (`FILE_ENCRYPTION_KEY`) on local disk and only served through signed-in API calls with access checks. No public bucket; no expiring links needed in this design |
| Secrets in the repo | None found. Only `*.env.example` files with blank values; one test-only password in an e2e spec |
| Encryption of ID data | Agent address, DOB and banking are field-encrypted. Client ID numbers/images aren't stored as fields at all (only the method and date, plus the uploaded record file, which is encrypted) |
| Audit log | Append-only (`AuditLog`, update/delete/truncate refused by trigger). Written for every state-changing API call, sign-ins, and every view/export of ID, banking or trust records |
| Dependencies | Backend `npm audit` now reports **3 high** (`effect` via the `prisma` CLI). Fix is a Prisma version change, which needs care |

## 5. Ontario compliance risks (flagged, not fixed)

| # | Risk | Where | Severity |
|---|---|---|---|
| 1 | **Overdue items stop blocking the broker's trade record signature.** `requireNoBlockingFindings` blocks only `BLOCKING` findings. Once a FINTRAC item is past due it becomes `BREACH` and no longer blocks | `obligations/service.ts:154` | High |
| 2 | **A deal can be marked Closed with documents or FINTRAC records missing.** `markClosed` checks deal access only. Money steps after close are still gated separately (closing statement, approvals), but the deal shows "Closed" | `deals/lifecycle.ts:193` | Medium |
| 3 | "Mark firm" is a big blue button even when the deal check shows 8 things to fix. It does require representation consents, but not documents | Overview tab | Medium (UX) |
| 4 | Moves trust money automatically? **No.** No bank connection; matches and payouts are records only | bank, trust, approvals | OK |
| 5 | Sends to a client, lawyer or other brokerage without approval? **No.** Email goes only to internal users (renewal reminders) | `notify/email.ts`, outbox | OK |
| 6 | Skips multiple-representation consent? **No.** Firm and trade record steps require it (s.22) | `obligations/tresa.ts`, `markFirm` | OK |
| 7 | Lease settlement and co-op/referral payouts | Gated off in the database until counsel signs off | OK (as instructed) |

## 6. UI/UX review (390px phone and 1440px desktop)

Screenshots: `docs/screens/prompt-r/` (28 files, `phone-*` and `desktop-*`). Measured on each screen: tap targets under 44px, text under 14px, sideways scrolling.

**Across the app:** no sideways scrolling at 390px (good). Body text is 16px (good). The header's **Sign out** and **Menu** buttons are 32–34px tall (under 44) on every phone screen. Deal tabs scroll off the right edge on a phone ("Of…" is cut off) with no hint. The brand shows as "Zareh Homes · Back Office". The Kingsway logos aren't used yet (left for Prompt UI).

| Flow | Score (1–5) | Main action / taps | Top 3 fixes |
|---|---|---|---|
| **Agent submits a deal** (`agent-03/04/05`) | **3** | "Open the deal". about 12 fields to fill, on one form 3,172px tall on a phone (about 4 screens of scrolling) | 1) Split into steps (type & side → property & price → client → deposit & commission). 2) Don't ask for commission and split % at intake; the plan computes it. 3) Save as draft |
| **Agent sees what they owe today** (`agent-01`, `agent-05`) | **2** | Home is "Your business" (YTD volume, GCI, payouts). The to-do list lives inside each deal | 1) Make Home a "Today" list across all deals (overdue → due today → coming up), one action each. 2) Move YTD money below it. 3) Fix the contradiction on the deal: the deal check says "no conditions recorded" while Next steps says "All conditions are resolved: mark the deal firm" |
| **Office reviews a deal** (`office-01..04`) | **3** | "Review" per document. Clear oldest-first queue | 1) Viewer beside the findings, with Accept / Reject in place. 2) Filters (agent, closing date, has missing items). 3) Rejecting should create a task and email the agent |
| **Broker signs** (`broker-01..03`) | **2** | `/approvals` lists payouts, plans, bank files, reconciliations, but **not trade records**. Those are signed from each deal's Trade record tab ("Prepare the trade record sheet") | 1) One sign-off queue: one item per screen, every check listed, Approve at the bottom. 2) Bigger tap targets ("Open closing" link is 20px tall). 3) Signature pad + "I've reviewed the unsure items" tick |

**What a tired agent at 10pm would misread:**
- "Check" and "Fix" badges look alike in pale colours.
- "Late: … Done late: the broker of record reviews it" is unclear.
- "My compliance" is the page title for the money screen at `/oversight/me`.
- Empty states are good ("Nothing needs revision. You're all caught up.").
- Loading and error states exist (covered by e2e `05-errors-mobile`).
- Contrast looked fine. Not measured with a tool; that's for the Prompt 16 pass.

## 7. Code quality

- **Type errors:** none (backend and frontend `tsc` clean).
- **Lint:** no linter set up in either package.
- **Failing test:** 1 (date mismatch, §1).
- **Audit:** 3 high (§4).
- **Dead or stray code:**
  - `zareh-agent.html` at the repo root is unrelated to the app and loads a CDN stylesheet.
  - Demo data screens (`dashboard/demo-data.ts`, `pipeline/demo-data.ts`) only load in dev or with `VITE_ENABLE_DEMO=true`, labelled "Demo data". Fine.
- **Duplicated logic:** low.
  - Commission maths lives once in `commission-engine/` and the backend imports it.
  - The deal check and the obligations engine overlap a little (the deal check reuses obligations findings).
  - Side lists like `["LISTING","DUAL","LANDLORD"]` are repeated in several files; this should be one helper.
- **Big files:** `bank/service.ts` (1,021 lines) and `admin/AdminPage.tsx` (844) are due for splitting.
- **Tests that exist:**
  - 223 backend tests, all on real PostgreSQL: money maths, trust, closing, dates and holidays, permissions, FINTRAC/TRESA, RECO.
  - 6 commission engine tests.
  - 25 frontend tests.
  - 48 importer tests.
  - 47 browser tests.
- **What's untested:**
  - Frontend components are mostly covered only through e2e.
  - No test for risk #1 (BREACH no longer blocking).
  - No test that marking Closed requires documents.
  - No phone-width tests except the error/mobile file.

## 8. Recommendation

| Area | Keep / refactor / rebuild | Why |
|---|---|---|
| Stack (Fastify, Prisma, PostgreSQL, React/Vite) | **Keep** | It works, it's tested, and the plan allows a change only "for a good reason". Moving to Next.js/Supabase/Vercel would throw away 26 migrations, 129 money triggers and ~350 tests for no gain. It would also break your standing rule not to swap the database or framework just because |
| Trust, bank matching, reconciliation, payouts as records, closing/CDA, commission engine | **Keep** | The strongest part. Matches the plan's "nothing moves money" rule already |
| TRESA/FINTRAC obligations, deal check, audit log, auth (password + two-factor) | **Keep**, fix risks #1 and #2 | Solid base for Prompts 9–12 |
| Multi-brokerage | **Refactor** (add) | Add a `Brokerage` table with settings (identity, fees, checklists, logo, colours), `brokerageId` on every table, and RLS policies. Move env-var identity into it **without changing existing records' identity** (your instruction) |
| Deal lifecycle / checklists | **Refactor** | Add stages, per-item checklist (owner, due, status) and editable templates on top of today's statuses and deal check |
| Deposits | **Refactor** | Move to a `deposits` table (many per deal) for leases (first + last) and pre-con. Pre-con money waits on the accountant sheet |
| Agent home, mobile portal, broker queue, office single screen | **Rebuild the screens** (Prompt UI) | The data is there; the screens are organised around back-office pages, not "what do I do today" |
| FINTRAC guided flow, invoices, monthly billing, reminders engine, SkySlope, Ask Akbar, in-app ledger | **Build new** (Prompts 5/3/6/11/13/15/17) | Not there yet |

**Order to do the work:**
1. Small safe fixes:
   - risks #1 and #2
   - the date-mismatch test
   - npm audit
   - a linter
2. **Prompt UI**: full clickable interface on sample data, using the Kingsway logos and a "Deal Desk" placeholder name.
3. Multi-brokerage foundation:
   - brokerage table and settings
   - `brokerageId` on every table
   - RLS policies
   - deposits table
4. Prompts 9 → 12 (lifecycle, paperwork review, reminders, broker sign-offs).
5. 13 (SkySlope, once you have keys).
6. 14–16.
7. 17–19, once the accountant decision sheet and brokerage structure sheet are signed.

Stopping here. Waiting for your go.
