# Kingsway Deal Desk – Claude Code build prompts

Dec 15, 2026 · Built from the runway.deals screen recording

> Transcribed into this repo from Daniel's PDF of the same name (28 pages). Run order: Prompt R first, then Prompt UI, then 9 to 19. One prompt at a time.

## What the recording shows

Runway.deals is a browser-based back office for brokerages. Six modules, all tied to one
deal file:
1. Deal intake – documents land in one review queue and become a deal file. Each deal
gets a readiness score (e.g. 82), a status bar (In review → … → Closed) and three tabs:
To fix, Compliance, Documents (APS, Confirmation of Co-operation, Buyer Rep,
Receipt of Funds).
2. Trade management – a trade record sheet (parties, property, dates, conditions,
deposits) beside the documents. Invoices are generated and emailed straight from
the trade, then the receipt is tracked on the same record.
3. Banking automation – deposit trust, commission trust and general accounts kept
separate. Bank lines get suggested matches to trades; rules auto-match the clean
ones; everything else stays in an exceptions queue. Matching never releases a
payment.
4. FINTRAC workflows – a guided, one-question-at-a-time client ID flow for the agent
(person or company, POA/trustee, DOB, ID method, hand-the-phone-to-the-client or
secure link), then a review-and-sign screen. The office sees the record and evidence
on the deal.
5. HR & onboarding – agent records, agreements and recurring billing in one workflow.
6. Agent portal (mobile) – dashboard (total trades, closed GCI, pipeline GCI, paid to
you), Needs your attention list, Submit a deal, Tasks, Inbox.

**Where it fits you:** this is the same system you started planning to replace Lone Wolf –
built generic so other brokerages can use it, with Kingsway as brokerage #1. Your existing
Deal Upload app becomes the seed of Module 1.

**One rule:** use it for ideas, not as a copy. Don't reuse their wording, layout, name or the
runway/airplane branding. The prompts below build your own version.

## How to use these prompts

- Run them in Claude Code, **in order**, one per session. Don't start the next until the
current one passes its checks.
- Prompt 0 creates a CLAUDE.md file that every later session reads, so you don't repeat
the context.
- Test with fake data only. No real client info until Akbar signs off on compliance
(TRESA, trust, FINTRAC, privacy).
- Suggested stack (Claude Code can change it if it has a good reason): Next.js +
TypeScript, Supabase (Postgres, login, file storage, row-level security), Resend for
email, Vercel hosting.

## Prompt 0 – Project setup + CLAUDE.md

```text
Create a new project called "deal-desk": a multi-brokerage back-office web
app for Ontario real estate brokerages. Kingsway Real Estate Brokerage Inc.
is the first tenant, but nothing can be hard-coded to Kingsway — every
brokerage-specific value (name, address, fee schedule, bank accounts, broker
of record, compliance officer, logo, colours) lives in a per-brokerage
settings table.
Stack: Next.js (App Router) + TypeScript, Tailwind, Supabase (Postgres, Auth,
Storage, row-level security), Resend for email, deploy to Vercel. Mobile-first for agent screens, desktop-first for office screens.
Write a CLAUDE.md at the repo root covering:
- Purpose: replace Lone Wolf for deal intake, trade records, trust/commission
banking reconciliation, FINTRAC records, agent onboarding/billing, and a
mobile agent portal.
- Roles: platform_admin, broker_of_record, office_admin, bookkeeper,
compliance_officer, agent. Agents only ever see their own deals and records.
- Ontario context: TRESA/RECO rules, OREA/TRREB forms (APS, Confirmation of
Co-operation, Buyer/Seller Rep, FINTRAC Individual ID Information Record,
Receipt of Funds Record), three bank accounts per brokerage (real estate
trust for client deposits, commission trust agents are paid from, general),
HST 13%, CAD.
- Rules for every session: tenant isolation through RLS on every table; audit
log on every create/update/delete; documents in private storage buckets with
signed URLs only; no real client data in seeds or tests; never auto-release
money; ask before adding a paid third-party service.
- Build order: 1 data model/auth, 2 deal intake, 3 trade records + invoices,
4 banking, 5 FINTRAC, 6 onboarding/billing, 7 agent portal, 8 marketing site.
Then scaffold the app, set up Supabase locally, add lint/typecheck/test
scripts, and a seed script that creates a demo brokerage ("Demo Realty") with
fake agents. Stop and show me the folder structure and CLAUDE.md.
```

## Prompt 1 – Data model, login and permissions

```text
Read CLAUDE.md. Build the core data model and auth.
Tables (all with brokerage_id, created_at, updated_at, created_by, and RLS):
- brokerages (settings JSON: fee schedule, HST rate, bank accounts, broker of
record, compliance officer, branding)
- users + memberships (user ↔ brokerage ↔ role)
- agents (licence/RECO number, status, start date, billing plan)
- deals (type: sale | lease | precon | commercial; side: buyer | seller |
both | tenant | landlord; status pipeline; property address; MLS number;
price; closing date; agent_id; readiness_score)
- deal_parties (buyers, sellers, tenants, landlords, co-op brokerage + agent,
lawyers)
- deal_conditions (description, due date, waived/fulfilled date)
- deposits (amount, due date, received date, held by: this brokerage | other
brokerage | builder | lawyer)
- documents (deal_id, doc_type, file path, signed yes/no, uploaded_by, review
status)
- tasks (deal_id or agent_id, assignee, due date, status, source: missing_doc
| compliance | office_request)
- audit_log (who, what, before/after, when)
Auth: Supabase email magic link + password. Role-based access: agents see
only their own deals; office roles see all deals in their brokerage; nobody
sees another brokerage.
Write tests proving: an agent can't read another agent's deal; a user from
Brokerage A can't read Brokerage B; every write creates an audit_log row. Run
them and show me the results.
```

## Prompt 2 – Deal intake + review queue

```text
Read CLAUDE.md. Build deal intake.
Agent side: "Submit a deal" flow — pick deal type and side, enter
address/MLS/price/closing, add parties, upload documents (drag and drop or
phone camera, PDF/JPG/PNG/HEIC). Save as draft or submit.
Required documents by deal type, configurable per brokerage in settings.
Kingsway defaults:
- Resale sale: APS, Confirmation of Co-operation, Buyer or Seller Rep
agreement, FINTRAC ID record per client, Receipt of Funds Record, RECO
Information Guide acknowledgement, waivers/amendments as they happen
- Lease: Agreement to Lease, Confirmation of Co-operation, Tenant/Landlord
Rep, rental application, deposit receipt, RECO guide acknowledgement
- Pre-con: APS + schedules, worksheet, builder deposit structure, Buyer Rep,
FINTRAC ID
Office side: a review queue (table view, desktop) with filters by status,
agent, closing date, "has missing items". Opening a deal shows a deal file
page: readiness score ring, status bar, and three tabs — To fix, Compliance,
Documents — with an in-browser document viewer beside the findings.
Readiness score = % of required items complete (documents present and
accepted, conditions dated, deposits recorded, FINTRAC done). Each missing
item auto-creates a task for the agent.
Office can accept or reject each document with a note; rejecting creates a
task and emails the agent. Show me the agent submit flow on a phone-size
screen and the office queue on desktop.
```

## Prompt 3 – Trade record sheet + invoices

```text
Read CLAUDE.md. Build trade management.
When the office accepts a deal, it gets a trade number (brokerage prefix +
year + sequence, e.g. KW-2026-0142) and a trade record sheet: parties,
property, dates, conditions, deposits, commission (gross, co-op split,
brokerage fee, agent net), HST, and payment status. Supporting documents show
alongside it.
Commission calc uses the brokerage's fee schedule from settings. Kingsway
defaults (all + HST): $399 per sale, $125 per lease, $299 per pre-con
instalment for the first 2 instalments only, commercial on a sliding scale
(make the scale editable). Agent keeps the rest. Show the math line by line
on the sheet.
Invoices: generate a branded PDF invoice from the trade (to the co-op
brokerage, builder or lawyer), email it from the app with the PDF attached,
log the send on the trade, and track status: draft → sent → partially paid →
paid. One-click resend and reminder.
Export the trade record sheet as a PDF for the file. Add tests for the
commission and HST math, including a pre-con deal with 4 instalments (only
the first 2 charged).
```

## Prompt 4 – Banking reconciliation

```text
Read CLAUDE.md. Build banking reconciliation. Start with file import, not a
live bank connection.
- Each brokerage has three accounts in settings: real estate trust,
commission trust, general. Keep them strictly separate in every screen and
report.
- Import bank activity by CSV or OFX/QFX (TD format first, then a generic
column-mapper for other banks). Dedupe repeat imports.
- For each bank line, suggest matches to open deposits, invoices or agent
payouts using amount, date window, and names/trade numbers found in the
description. Show a confidence score and why it matched.
- Matching rules (editable per brokerage): e.g. exact amount + trade number
in memo + within 3 days = auto-match. Everything else goes to an Exceptions
queue.
- Staff can confirm, reject, split one line across trades, or leave it for
later. Every action is in the audit log.
- Matching NEVER moves or releases money. Agent payouts are a separate
approval step (bookkeeper prepares, broker of record approves) and only
produce a payout record + report, not a bank transfer.
- Reports: trust account ledger per trade, monthly trust reconciliation (bank
balance vs ledger vs outstanding items) in a format the accountant can use,
unmatched items list.
Write tests for the matcher, including near-miss amounts and two deposits of
the same amount on the same day.
```

## Prompt 5 – FINTRAC client ID workflow

```text
Read CLAUDE.md. Build the FINTRAC client identification workflow for agents.
Flow, one question per screen on mobile, with Back/Next and a progress bar:
1. Is this a person or a company?
2. Is someone signing for them (power of attorney, estate trustee)? If yes,
collect that person too.
3. Name, date of birth, address, occupation (person) — or legal name,
address, business type, directors, beneficial owners 25%+ (company).
4. How are you confirming identity? Photo ID in person / by camera, credit
file, dual-process. Branch the next questions by method.
5. How will you get what the ID says? "Hand them my phone" (client fills
their part on the agent's phone) or "Send a secure link" (expiring one-time
link to the client's phone). Or "I'll type it from the ID."
6. ID details: type, number (masked after entry), issuing jurisdiction,
expiry. Checks: did you see the original, does the photo match, does the name
match.
7. Third-party determination and politically exposed person / head of
international organization questions.
8. Review screen showing every answer with a Change link, then the agent
signs and files.
Outputs: a completed record attached to the deal (and printable as a PDF),
the evidence files, and a Compliance tab status on the deal. The compliance
officer gets a review queue and can return a record with a note.
Security: ID numbers and ID images encrypted at rest, visible only to the
agent on the deal and compliance roles, access logged. Add a retention
setting (default 5 years after the deal closes). Put a short note in the app
that the software supports the brokerage's compliance program but doesn't
replace it.
```

## Prompt 6 – Agent onboarding + monthly billing

```text
Read CLAUDE.md. Build agent onboarding and billing.
Onboarding checklist per new agent (editable template per brokerage):
independent contractor agreement, RECO registration number + expiry, E&O
insurance confirmation, HST number, direct-deposit form, emergency contact,
policy acknowledgements, headshot. Agent completes it in the portal; office
sees progress and can approve each item. Signatures with a simple e-sign
(typed name + drawn signature + timestamp + IP), stored as PDF.
Billing: recurring monthly admin fee from the brokerage's fee schedule
(Kingsway: $149/month + HST), plus per-trade fees pulled from Prompt 3.
Monthly agent statement (PDF + email): fees, trades, payouts, balance owing.
Track paid/unpaid. Reminders for expiring RECO registration and insurance 30
days ahead.
Office dashboard: active agents, onboarding in progress, balances owing,
expiring items.
```

## Prompt 7 – Agent portal (mobile)

```text
Read CLAUDE.md. Build the agent mobile portal as an installable PWA.
Bottom nav: Home, Deals, + (Submit a deal), Tasks, Inbox. Light and dark
mode.
Home: greeting, "X things need you, Y active deals, Z closing in the next 30
days"; cards for total trades (this year + all time), closed GCI this year
(gross before split/fees/tax), GCI in pipeline (from open deals), paid to you
this year (+ balance still owed). Below: "Needs your attention" list from
their open tasks, sorted by due date.
Deals: their deals with status and readiness. Deal page mirrors the office
deal file but read-only except for uploading requested documents and
answering office questions.
Tasks: open tasks with one-tap action (upload, answer, start FINTRAC record).
Inbox: messages from the office tied to a deal, with push notifications.
Agents never see other agents' data or the office back-office screens. Test
on a 390px-wide screen.
```

## Prompt 8 – Marketing site (for selling it to other brokerages)

```text
Read CLAUDE.md. Build a public marketing site for the product (name TBD — use
a placeholder brand I can swap).
Pages: home, one page per module (deal intake, trade management, banking,
FINTRAC, onboarding, agent portal), pricing (positioned below Lone Wolf),
security & privacy, FAQ, request a demo form (sends to me and saves the
lead).
Each module page: what problem it solves for an Ontario brokerage, a real
screenshot of our app with demo data, 3–4 "how it works" steps, a short FAQ,
and links to related modules.
Write all copy fresh in plain, direct language. Do not reuse wording, layout
or branding from any competitor site. Fast, accessible, mobile-first.
```

## Final check prompt (run before any real deal goes in)

```text
Read CLAUDE.md. Do a full go-live review and give me a written report:
1. Security: RLS on every table, storage buckets private, signed URLs expire,
secrets not in the repo, encryption on ID data, audit log coverage. Try to
break tenant and agent isolation and report what you tried.
2. Money: trust/commission/general separation in every report; nothing can
move funds; payout approval needs broker of record.
3. Records: every required document type for sale, lease and pre-con; FINTRAC
record completeness; retention settings.
4. Privacy: what personal info we store, who can see it, how to export or
delete on request.
5. A one-page list of decisions the broker of record must sign off on before
going live.
Fix anything you can fix safely; list the rest.
```

# Part 2 – Deal Secretary + Ask Akbar

The deal secretary is the core of the system: it walks every deal from offer prep in
SkySlope to closing, and it does the checking and chasing so no person has to. Modules 1–
7 from Part 1 plug into it.

**What it covers**

- Sales: seller side, buyer side, or both sides. Leases: landlord side, tenant side, or both
sides.
- Both sides can be one agent, or two agents in the brokerage. Both count as multiple
representation and need the right consents.
- At every stage it sends reminders, reviews paperwork, checks clauses and conditions,
tracks amendments, and collects lawyer and deposit info.
- The broker signs trade records and mutual releases once their review is approved.
- Ask Akbar answers agents' RECO, policy and deal questions. Anything it isn't sure of
goes to Akbar, and he's alerted before the agent calls him.
- Every agent in the brokerage signs up and uses it.

**Four rules in every prompt:**

1. If anything is unsure, flag it and alert someone. It never guesses.
2. Nothing goes to a client, a lawyer or the other brokerage without the agent's approval.
3. Nothing moves money.
4. The broker of record makes the final call on legal and compliance questions.

**Run order:** Prompt R first, because code already exists. Then Prompt UI (the whole
interface, clickable). Then 9 to 19.

**About the video being too big:** Claude Code can't take the screen recording. Paste the
"What the recording shows" section from the top of this doc instead. It's a full written
spec of the video. If it also wants pictures, send 5–6 screenshots rather than the video.

## Prompt R – Thorough review of what's already built (run this first)

```text
You already started building this app. Before writing any new code, do a
complete review of what exists. Do not change any code in this step — report
only.
The spec is CLAUDE.md plus the product description I'm pasting below (the
screen recording was too big to send, so this text replaces it). [PASTE "What
the recording shows" + Part 2 overview HERE]
Deliver a written report with these sections:
1. INVENTORY — folder structure, stack, database tables, routes/pages,
external services, env variables needed. What runs and what doesn't: install,
run the app and the tests, and paste the real output.
2. SPEC GAP TABLE — one row per feature in the spec: feature | status (done /
partly / missing / built differently) | file(s) | what's missing. Cover: deal
intake, trade records, invoices, banking match, FINTRAC flow,
onboarding/billing, agent portal, deal lifecycle for sale + lease on every
side (seller/buyer/both, landlord/tenant/both, same agent vs two agents),
paperwork reminders, clause/condition/amendment tracking, lawyer + deposit
info, broker sign-offs, mutual releases, SkySlope sync, agent sign-up, Ask
Akbar, full double-entry bookkeeping (replacing the outside bookkeeper), Lone
Wolf data migration, and the office admin's single work queue.
3. DATA MODEL REVIEW — can the schema represent: two agents from our
brokerage on one deal; one agent on both sides; a lease with first + last
deposit; multiple deposits; amendments that change a date or price (with
history); conditions with waived/fulfilled/expired states; lawyers for both
sides; multiple brokerages (tenants). List every place it can't.


4. SECURITY + PRIVACY — row-level security on every table (list any table
without it), agent-to-agent isolation, brokerage-to-brokerage isolation,
private file storage with expiring links, secrets in the repo, encryption of
ID data, audit log coverage. Actually try to read another agent's deal and
another brokerage's data and report what happened.
5. ONTARIO COMPLIANCE RISKS — anything that could move or release trust money
automatically, send something to a client without approval, skip multiplerepresentation consent, skip FINTRAC records, or mark a deal complete with
missing documents. Flag; don't fix.
6. UI/UX REVIEW — review as a senior product designer. Walk the key flows on
a 390px phone and a 1440px desktop: agent submits a deal, agent sees what
they owe today, office reviews a deal, broker signs. For each screen: what's
the one main action, is it obvious, how many taps, are labels plain English
(no jargon), empty states, loading/error states, colour contrast, tap target
size (44px min), what a tired agent at 10pm would misread. Score each flow 1–
5 with the top 3 fixes. Take screenshots and include them.
7. CODE QUALITY — type errors, lint, dead code, duplicated logic, tests that
exist vs what's untested (money math, dates, permissions first).
8. RECOMMENDATION — keep / refactor / rebuild for each area, with reasons,
and the order to do the work in. Then STOP and wait for my go-ahead.
```

## Prompt UI – Build the whole interface now (clickable, sample data)

Run this right after Prompt R. It builds every screen with fake data so you can click
through the whole app on your phone and desktop. The real back end (Prompts 9–19)
plugs into the same screens afterwards.
```text
Read CLAUDE.md and your Prompt R review. Build the COMPLETE user interface
now, clickable end to end, running on sample data. No real back-end work in
this step: put all data behind a typed data-access layer (lib/data/*) with a
mock implementation, so the real database swaps in later without touching
screens. If existing screens are worth keeping per your review, restyle and
reuse them; otherwise replace them.
ACT AS A SENIOR PRODUCT DESIGNER. Original design: do not copy runway.deals
or any other product's look, wording or branding.


DESIGN SYSTEM (build first, in components/ui, then use it everywhere):
- App name placeholder "Deal Desk" (one constant, easy to rename). Brokerage
branding (logo, accent colour) comes from brokerage settings.
- Calm, professional: white/near-white background, deep navy text and nav,
ONE accent colour, generous spacing, Inter font. Light and dark mode.
- Status set used everywhere, words + colour + icon (never colour alone):
Overdue (red), Due today (amber), Needs fix (orange), Unsure – check
(purple), Waiting on others (grey), In review (blue), Done (green).
- Components: button, input, select, date, file drop/camera upload, status
pill, stage bar, checklist row, deal card, person/lawyer card, money/deposit
card, condition card with countdown, document row with page-thumbnail +
flags, bottom tab bar, side nav, empty state, toast with undo, confirm
dialog, signature pad, chat bubble with sources.
- Tap targets 44px+, body 16px+, WCAG AA contrast, every screen has loading /
empty / error states.
ROLE SWITCHER (demo only, top-right): Agent / Office admin / Broker, so I can
see each view.
AGENT – mobile-first PWA (design at 390px, works on desktop):
1. Sign in: one login screen ("Sign in with TRREB" button shown as coming
soon, plus email link / Google / Microsoft).
2. Home "Today": greeting, one line "3 things need you today", list sorted
Overdue → Due today → Coming up, each with one action button. Below: tiles
for TRREB/PropTx, SkySlope, Ask Akbar; my numbers (trades this year, closed
GCI, pipeline GCI, paid to me).
3. Deals: list with filters (active, conditional, firm, closing soon, closed,
fell through), search.
4. Deal file: header (address, type, side, representation badge, trade #),
stage bar, "What's next" hero (top 1–3 items), then tabs: Checklist (grouped
by stage) | Conditions | Money (deposits, commission) | People (clients,
other side, lawyers both sides, co-op brokerage) | Documents (with flags +
page thumbnails) | Amendments (history) | Activity.
5. Start a deal wizard: Sale or Lease → my side (seller/buyer/both or
landlord/tenant/both) → if both: just me, or a second Kingsway agent (pick
from list) → property + price → parties → open in SkySlope. Shows the
multiple-representation consent requirement in plain words when both sides.
6. Tasks and Inbox (messages from the office, each tied to a deal).
7. Ask Akbar: chat; answers show sources and a confidence label; an escalated
answer shows "Call Akbar — he's been sent your question" with a call button;
FAQ browse by topic; my past questions.
8. FINTRAC ID flow: one question per screen with progress bar, back/next,


hand-phone-to-client mode, review screen with Change links, sign.
9. Fell-through flow: "Deal not proceeding" → reason → mutual release preview
→ status of signatures.
10. Profile & notifications (channels, quiet hours).
OFFICE ADMIN – desktop-first (1440px, usable on tablet):
11. Office home: ONE prioritized queue (deals to review, bank exceptions,
overdue invoices, unsure expenses, agent questions, emails to answer, monthend checklist) — each item shows why it's here and one action.
12. Deal review: document viewer on the left, findings (pass / problem /
unsure with page links) on the right, accept/reject per document.
13. Trade record sheet with commission + HST math shown line by line; invoice
preview + send.
14. Banking: three account tabs (real estate trust, commission trust,
general), bank lines with suggested matches + confidence, exceptions queue.
15. Books: month-end close checklist, trust reconciliation report, P&L, HST
worksheet, year-end package button.
16. Agents: list, onboarding progress, balances, expiring RECO/insurance.
17. Office inbox: emails matched to deals with drafted replies to approve.
18. Settings: brokerage profile, fee schedule, checklist templates per deal
type/side, reminder timings, SkySlope connection + sync health, Ask Akbar
knowledge sources.
BROKER – mobile-first and desktop:
19. Sign-off queue: one item per screen (trade record, mutual release, final
file review, trust reconciliation), every check listed, UNSURE items must be
ticked as reviewed before "Approve & sign" enables, signature pad, swipe to
next.
20. Ask Akbar escalations: open questions with agent, deal link and what the
assistant found; mark called / answered; "save as FAQ" button.
SAMPLE DATA (fake names and addresses only): 8 deals covering resale buyer
side (conditional, financing condition due in 20 hours), resale seller side
(firm, closing in 6 days, buyer lawyer missing), both sides one agent
(consent missing — red banner), both sides two Kingsway agents, pre-con buyer
side, lease tenant side (first + last deposit received), lease landlord side
(Standard Form of Lease pending), and a fallen-through deal with mutual
release awaiting broker signature. 3 agents, 1 admin, 1 broker. Plus sample
bank lines, invoices and Ask Akbar questions (some answered, some escalated).
WHEN DONE: run it, take screenshots of every screen at 390px and 1440px, put
them in /docs/screens, and give me a list of screens with their URLs so I can
click through. Then stop for my feedback.
```

## Prompt 9 – Deal lifecycle engine (offer to close)

```text
Read CLAUDE.md. Add this to CLAUDE.md first: "The deal secretary's job is to
remove manual checking and follow-up. If anything is uncertain, it flags and
alerts — it never guesses. Nothing goes to a client, lawyer or other
brokerage without the agent's approval. Nothing moves money. The broker of
record decides legal/compliance questions."
Build a deal lifecycle engine: every deal moves through stages, and each
stage has a checklist generated from the deal's TYPE x SIDE x REPRESENTATION.
TYPE: resale sale, pre-con sale, lease (commercial later).
SIDE: sale → seller side | buyer side | both sides. Lease → landlord side |
tenant side | both sides.
REPRESENTATION: one agent for one client; both sides with ONE agent; both
sides with TWO agents from our brokerage. Both-sides deals are multiple
representation — require the signed consent/disclosure forms before an offer
is presented, and show a red banner until they're on file. Whether one agent
may act for both sides is a per-brokerage setting (on/off), and if it's off,
block it with a clear message. Kingsway's setting is ON. Two-agent both-sides
deals must link both agents to one deal, give each agent their own side's
checklist, and split commission per side.
STAGES (sale):
1. Pre-offer — client file exists; RECO Information Guide acknowledged;
representation agreement signed (buyer rep / listing agreement); FINTRAC ID
started.
2. Offer prep — offer drafted in SkySlope; pre-send review (Prompt 10) passed
or overridden by the agent with a reason.
3. Negotiating — track each version (offer, sign-back, counter) with
timestamps; irrevocable deadline countdown.
4. Accepted (conditional) — signed APS + Confirmation of Co-operation
uploaded; deposit due (default "upon acceptance" = within 24 hours,
editable); condition deadlines created; lawyer info requested from both
sides; FINTRAC ID and Receipt of Funds records due.
5. Firm — every condition waived or fulfilled with the signed form on file;
or deal falls through → mutual release path (Prompt 12).
6. Pre-closing — amendments tracked (each one changes the record with
history); lawyer details complete; commission invoice ready; closing-week
reminders.
7. Closed — closing confirmed; deposit/commission handling handed to banking
module for staff (never automatic); file audit passes; broker final sign-off;
archived.


STAGES (lease): pre-offer (rep agreement, RECO guide), offer prep (Agreement
to Lease + rental application + credit/employment docs), negotiating,
accepted (deposit — first and last month's rent — tracked; Ontario Standard
Form of Lease prepared where required; conditions), firm, pre-move-in (lease
signed, tenant insurance, utilities, key handover date), completed, broker
sign-off, archived.
Each checklist item has: what it is, who owns it (agent, office, broker,
client, other side), due date (fixed or relative, e.g. "24h after
acceptance"), status (to do / submitted / under review / accepted / rejected
/ waived-by-broker), and the document or data that satisfies it. All
checklist templates are editable per brokerage in settings — don't hard-code
Kingsway.
A deal page shows: stage bar at top, "what's next" (the 1–3 items due
soonest) as the hero, then the checklist grouped by stage, then parties,
conditions, deposits, lawyers, amendments, documents, activity log.
Write tests for every TYPE x SIDE x REPRESENTATION combination (at least 9
sale + 9 lease cases) proving the right checklist is generated.
```

## Prompt 10 – Paperwork review (clauses, conditions, deposits, lawyers, amendments)

```text
Read CLAUDE.md. Build automatic paperwork review. When a document is uploaded
(or synced from SkySlope), read it and extract structured data, then check
it.
EXTRACT from the APS / Agreement to Lease and related forms: parties (full
legal names), property address, price/rent, deposit amounts + timing + who
holds them, irrevocable date/time, completion/closing or lease start date,
each condition (type, deadline, who it benefits), chattels/fixtures, rental
items, HST clause, title search/requisition date, schedules attached,
signatures and initials on every page, brokerage + agent names both sides,
lawyer details if present. Amendments, waivers, notices of fulfillment and
mutual releases update the deal record and keep history.
CHECKS (each returns pass / problem / UNSURE with the exact page and
wording):
- Missing signatures or initials; blank required fields; schedule referenced
but not attached
- Dates: closing on a weekend or stat holiday; condition deadline after
closing; irrevocable already passed; dates that don't match between documents
- Deposit: amount/timing matches the trade record; deposit holder is named
- Names and address identical across APS, Confirmation of Co-operation, rep
agreement and FINTRAC records
- Price and deposit in numbers match words
- Multiple representation consent present on both-sides deals
- Conditions: every condition has a deadline and a waiver/fulfillment or
release on file by that deadline
- Lease: Standard Form of Lease where required, deposit amounts within what
the rules allow (flag for review rather than decide)
- Clause library: compare each clause against a brokerage-approved clause
library; anything unusual or custom is flagged "review with broker" — not
judged as right or wrong
RULES: Extraction confidence under the threshold (setting, default 90%) =
UNSURE, which creates a review task and alerts the agent + office. Never mark
a problem as resolved on its own. Every finding links to the page image so a
person can confirm in one tap. Use an AI vision/text model through a serverside function; never send documents to a service not listed in CLAUDE.md, and
log every AI call against the deal.


Build a test set of 10 fake APS/lease PDFs with planted errors (missing
initial, weekend closing, mismatched names, missing schedule) and show me the
detection rate.
```

## Prompt 11 – Deal secretary reminders and follow-up

```text
Read CLAUDE.md. Build the automated deal secretary: it watches every open
deal and chases what's due, so no one checks by hand.
ENGINE: a scheduled job every 15 minutes plus event triggers (document
uploaded, SkySlope sync, stage change). It reads each deal's checklist and
creates reminders.
REMINDER LADDER (all timings editable per brokerage):
- Deposit: at acceptance, +12h, +20h; at 24h with no proof → URGENT to agent
+ office + broker
- Conditions: 72h, 24h and 4h before each deadline, until a waiver, notice of
fulfillment or mutual release is on file
- Irrevocable on an outgoing offer: 2h before
- Missing documents: daily digest to the agent; office sees items over 48h
- Lawyer info: requested at acceptance, then every 48h until both sides are
filled in
- FINTRAC: ID record and Receipt of Funds due → reminders until filed
- Closing / lease start: 14, 7, 2 and 1 days before
- Amendment uploaded → recheck all dates and notify anyone whose date changed
CHANNELS: in-app inbox + push, email, SMS (Twilio). Per-user quiet hours (no
SMS 9pm–8am except URGENT). Daily 7:30am agent digest: "Today" list in order
of what's due first. Office gets a daily exceptions board instead of
individual pings.
DRAFTS, NOT SENDS: for anything going to a client, lawyer or other brokerage
(e.g. request for lawyer info, deposit reminder to the buyer, firm-deal
letter to lawyers), the system prepares the message and the attachment and
the agent approves with one tap. Nothing external sends on its own.
ESCALATION: overdue item → agent, then office at +X hours, then broker. Every
reminder, open and action logged on the deal.


Avoid alert fatigue: bundle non-urgent items, never send the same reminder
twice in an hour, and let agents snooze a non-compliance item for a set time
with a reason.
```

## Prompt 12 – Broker sign-offs: trade records and mutual releases

```text
Read CLAUDE.md. Build the broker review and signing flow.
TRADE RECORD: when a deal goes firm (or a lease is accepted), the system
builds the trade record sheet from the extracted data (Prompts 3 + 10). The
office reviews it, then it goes to the broker's queue. The broker sees: the
trade record, a list of every check (green / red / unsure), and the source
documents side by side. Buttons: Approve & sign / Send back with note.
Approve applies the broker's e-signature (stored signature + name + timestamp
+ IP), locks the record, and generates the signed PDF into the deal file. Any
later amendment unlocks it and needs a new sign-off, with both versions kept.
MUTUAL RELEASE (deal falls through): agent starts "Deal not proceeding" with
a reason. The system prepares the mutual release with the deal's details and
how the deposit is to be paid out, collects signatures from both parties and
both brokerages through the e-sign flow (or SkySlope), then the broker
reviews. If the broker's review is accepted, the broker signs and the release
is locked in the file. The deposit release itself stays a separate staff step
in banking — the system only creates the task. If parties disagree on the
deposit, block the flow and alert the broker immediately.
FINAL FILE REVIEW: at closing, the broker gets a one-screen summary (all
checklist items, exceptions, waivers) and signs off to archive.
RULES: only the broker of record (or a delegate the broker names in settings)
can sign. Anything flagged UNSURE must be explicitly acknowledged before
Approve is enabled. Every sign-off is in the audit log. The broker queue
works on a phone: one deal per screen, Approve at the bottom, swipe to next.
```

## Prompt 13 – SkySlope integration

SkySlope has two APIs. The Transaction Management API uses an access key and secret
that each user creates in their own account. A broker or admin key can see every file in
the brokerage. It has no webhooks, so the app checks for changes on a timer. The
Forms/Offers API is the one for building offers, and SkySlope has to approve you as a
partner before you get access.

```text
Read CLAUDE.md. Build a SkySlope integration layer.
REFERENCE: SkySlope Transaction Management API (docs: api.skyslope.com) —
HMAC auth with a user-generated Access Key + Secret; a Broker/Admin key sees
all brokerage files; NO webhooks → we must poll. SkySlope Forms/Offers
partner API (OAuth 2.0 with PKCE) is partner-gated — build the code behind a
feature flag so it can switch on once we're approved.
BUILD:
1. Settings page: brokerage connects SkySlope with the broker/admin Access
Key + Secret (encrypted at rest, never shown again, test-connection button).
Optional per-agent keys.
2. Sync job every 10 minutes (and an on-demand "Sync now" button on each
deal): pull listings and sales/lease files, their checklist status,
documents, parties and key dates. Match them to our deals by SkySlope file
ID, then address + agent. Unmatched files go to an office "link or create"
queue — never auto-create a duplicate.
3. New documents from SkySlope → stored in our deal file → run Prompt 10
review → update the checklist.
4. Push: create a SkySlope transaction from our deal when the agent starts an
offer, so they draft the offer in SkySlope with the details pre-filled.
5. Conflict rule: if SkySlope and our record disagree on a date, price or
name, don't overwrite — flag UNSURE and alert the agent + office.
6. Rate-limit handling, retries with backoff, and a sync-health panel (last
success, errors) visible to the office. Alert the office if sync fails for 1
hour.
Write an adapter interface so the app works with a mock SkySlope in tests and
in local dev. Do not call the live API in tests.
```

Before this prompt runs, two things on your side: get the broker/admin Access Key and
Secret from SkySlope, and contact SkySlope about partner access to the Forms/Offers
API.

## Prompt 14 – Agent sign-up and rollout

```text
Read CLAUDE.md. Build agent sign-up so every agent in the brokerage can join
and start using it in under 10 minutes.
- ONE LOGIN, ONE HOME: agents sign in once and land on a home screen with
everything: deal dashboard, Ask Akbar, and tiles that open TRREB/PropTx and
SkySlope. Build auth behind an identity-provider interface so "Sign in with
TRREB/PropTx" can be switched on if PropTx approves us as an SSO vendor.
Until then, use email magic link + Google/Microsoft sign-in, and capture each
agent's board membership number to verify they're active. Don't assume every
agent is on TRREB: some may be on other boards.
- Office sends invites (single or bulk from a CSV of name, email, phone).
Agents get a link, set a password or use a magic link, and land in a 4-step
setup: profile + RECO number, notification preferences (push/SMS/email, quiet
hours), connect SkySlope (optional, or use the brokerage key), install the
app to their phone home screen (PWA prompt with instructions for iPhone and
Android).
- First-run tour: 3 screens max — Today, Deals, Ask Akbar. Skippable.
- A demo deal pre-loaded so they can tap around without real data; deletable.
- Office adoption dashboard: invited / joined / active this week / deals
submitted per agent.
- Agents who haven't joined after 3 days get one reminder; after 7 days the
office is notified. No further nagging.
- Help: a "How do I…" page with 10 short answers and a contact-the-office
button.
```

## Prompt 15 – Ask Akbar

```text
Read CLAUDE.md. Build "Ask Akbar": an assistant inside the agent dashboard
that answers questions about RECO/TRESA rules, brokerage policy, FAQs, deal
questions and problems — and hands anything uncertain to Akbar (broker of
record).
KNOWLEDGE BASE (admin-managed, per brokerage): upload approved sources only —
the brokerage policy manual, Akbar's approved FAQ answers, and public
RECO/TRESA material (Code of Ethics, bulletins, the RECO Information Guide),
plus a FORMS FAQ: for every OREA/TRREB form agents use (APS, Agreement to
Lease, rep agreements, Confirmation of Co-operation, amendments, waivers,
notices of fulfillment, mutual releases, FINTRAC records): what it's for,
when it's used, who signs, common mistakes, and the questions agents actually
ask. Each source has an owner, date and "approved by" field. The assistant
answers ONLY from these sources (retrieval), never from general AI knowledge.
EVERY ANSWER shows: the answer in plain English (3–6 sentences), the
source(s) it came from with a link, and a confidence label. If the question
is about a specific deal, it can read that deal's record (agent's own deals
only).
ESCALATE TO AKBAR — the assistant must NOT answer, and instead shows "Call
Akbar — he's been sent your question" with a call button, when:
- the approved sources don't clearly answer it, or confidence is below
threshold
- it's a judgement on a specific deal (e.g. can I do X on this deal),
multiple representation, a deposit dispute, a mutual release, a complaint,
anything about trust money, a possible RECO violation, or legal advice
- the agent taps "I still need Akbar"
On escalation, BEFORE the agent calls: Akbar gets an SMS + email + app alert
with the agent's name, the question, the deal link, and what the assistant
found (if anything), so he's prepared. The question goes into Akbar's queue
with status open / called / answered.
LEARNING LOOP: after Akbar answers, he (or the office) can turn it into an
approved FAQ entry in one tap; it then answers future questions. Nothing
enters the knowledge base without his approval.
Also: a browsable FAQ list by topic, a "Recent questions" history per agent,
and an admin report of the most-asked topics (to spot training needs). Footer
on every answer: "General guidance from brokerage-approved sources — not


legal advice. When in doubt, call Akbar."
Test with 20 questions: 10 answerable from the seeded sources, 10 that must
escalate. All 10 escalations must escalate; report results.
```

## Prompt 16 – UI/UX pass

```text
Read CLAUDE.md. Act as a senior product designer. Do a full UI/UX pass on
every agent, office and broker screen, then implement the fixes.
Principles to enforce:
- Agents open the app to answer one question: "what do I owe today?" The
Today screen answers it in under 3 seconds — overdue first (red), due today
(amber), coming up (grey). One tap from each item to the fix (upload, approve
a draft, sign).
- One primary button per screen. Plain words: "Upload signed waiver", not
"Submit document type 123".
- Deal page: stage bar → What's next → checklist. Parties, lawyers, deposits
and conditions as compact cards, not long forms.
- Mobile-first for agents and the broker queue (390px), desktop-first for the
office queue (1440px). Tap targets 44px minimum, body text 16px minimum, WCAG
AA contrast, works in dark mode.
- Every list has an empty state that says what to do next; every action has
loading, success and error states; destructive actions need confirm + undo.
- Upload from phone camera with auto-crop and multi-page; show the page
thumbnail next to every flagged issue.
- Status words are consistent everywhere (pick one set and use it).
- Notifications open straight to the item they're about.
Deliverables: before/after screenshots of each key screen, a list of what
changed, and a 5-task usability script I can hand to 3 agents (e.g. "Find
what's overdue on your deals and upload the missing waiver") with time-to-complete targets.
```

# Part 3 – Off Lone Wolf for good, no outside bookkeeper

The goal: the app runs the whole back office, Lone Wolf is shut off, and the accountant
only files the company's taxes. One office admin runs everything from one screen, and
the system does the routine work.

**One caution:** have the accountant look at the setup once (chart of accounts, HST setup,
year-end package format) before cut-over. That's an hour of their time, and it means their
year-end filing works off your books with no rework.

## Prompt 17 – Full bookkeeping (replaces the bookkeeper)

```text
Read CLAUDE.md. Add to CLAUDE.md: "Goal: replace Lone Wolf completely and
remove the need for an outside bookkeeper. The accountant only files the
company's taxes from our year-end package."
Build proper double-entry bookkeeping inside the app.
1. CHART OF ACCOUNTS: a real-estate-brokerage template (editable per
brokerage), with separate ledgers for the real estate trust account,
commission trust account and general account. Trust has a sub-ledger per
trade so every trust dollar is tied to a deal.
2. AUTOMATIC ENTRIES from events already in the app — no manual journal work
for normal activity:
- deposit received into trust (from a confirmed bank match) → trust
liability for that trade
- commission received / earned on closing → commission trust
- agent payout approved → payout entry (recording only; the money still
moves outside the app)
- brokerage fees and monthly agent billing (Prompts 3 + 6) → revenue + HST
collected
- invoices and payments → receivables
Every entry links back to the deal, invoice, bank line or bill that caused
it.
3. EXPENSES: import the general account bank feed and upload receipts by
phone photo or email forward. Categorize with saved rules first, AI second;
anything below the confidence threshold is UNSURE and goes to the admin's
queue. Track HST paid for input tax credits.


4. MONTH-END CLOSE checklist the admin runs (target under 1 hour): reconcile
all three bank accounts, trust reconciliation (bank vs trust ledger vs pertrade balances, three-way, must tie to the cent), unmatched items list, HST
summary. The broker reviews and signs the trust reconciliation in the app.
Closed months lock; changes after that need the broker and leave a trail.
5. REPORTS: P&L, balance sheet, trial balance, general ledger detail, trust
reconciliation, per-trade trust ledger, AR aging, agent balances, HST
worksheet for the filing period (filing frequency is a setting).
6. YEAR-END PACKAGE for the accountant: one click exports the trial balance,
GL detail, adjusting entries, bank reconciliations, HST summary, fixed assets
list and agent payment totals for year-end slips, as Excel/CSV plus a
QuickBooks/Xero-compatible import. Format to be confirmed once with our
accountant.
Tests: every auto-entry balances (debits = credits); the trust reconciliation
ties out on a seeded month with deposits, a fallen-through deal, a closing
and a payout; HST math on fees and expenses.
```

## Prompt 18 – Lone Wolf migration

```text
Read CLAUDE.md. Plan and build the move off Lone Wolf.
1. EXPORT LIST: write me the exact list of exports to pull from Lone Wolf
(agents and their plans, all trades open and closed for the retention period,
parties, commission records, AR, agent balances, trust balances per trade, GL
opening balances, documents). I'll pull them; you don't log into Lone Wolf.
2. IMPORT with a mapping screen: each Lone Wolf field → our field, preview
before import, nothing imports with unmapped required fields.
3. TIE-OUT REPORT: after import, totals must match Lone Wolf to the cent —
trust balance per trade, total trust, AR, agent balances, GL trial balance.
Any difference blocks cut-over and is listed line by line.
4. PARALLEL RUN: run both systems for one full month; compare month-end
reports side by side.
5. CUT-OVER at a month-end (ideally the start of the fiscal year), signed off
by the broker in the app.
6. ARCHIVE: keep the Lone Wolf exports as a read-only archive inside the app
for the records retention period, searchable by trade.
```

## Prompt 19 – The office admin's one screen

```text
Read CLAUDE.md. One person does admin, bank recs, invoicing, billing, agent
input, follow-ups, emails and agent questions. Build her a single "Office"
home screen so the system does the routine work and she only handles
exceptions.
HOME = one prioritized queue, never more than one screen of items before
"show more":
- Deals to review (new submissions, documents flagged by Prompt 10)
- Bank lines that need a decision (Prompt 4 exceptions)
- Invoices overdue / payments to confirm
- Expenses marked UNSURE
- Agent questions Ask Akbar couldn't answer that aren't RECO/legal (e.g.
"when's my cheque?") — RECO/legal ones still go to Akbar
- Emails to the office inbox that need a reply
- Month-end close checklist when due
Each item: what it is, why it's here, the one action to clear it, and "done"
removes it.
OFFICE INBOX: connect the office email (Gmail/Outlook). Incoming emails are
matched to deals/agents, sorted (documents → attached to the deal
automatically; questions → drafted reply; invoices/bills → expenses). Replies
are drafts she approves; nothing sends on its own.
AGENT QUESTIONS the system can answer from data (deal status, payment status,
what's missing, my balance) are answered instantly in the agent portal, so
they never reach her.
WEEKLY SUMMARY to Daniel and Akbar every Monday 8am: deals
opened/firm/closed, money in trust, overdue items, anything escalated.
Measure her time: track items handled per week and time-to-clear so we can
see the workload drop.
```

## Decisions needed from Daniel

Each of these changes what gets built. Until you answer, the prompts use the default shown.

| # | Decision | Default in the prompts |
|---|---|---|
| 1 | Can one Kingsway agent act for both sides of the same deal? | DECIDED: Yes. One agent can do both sides, or two Kingsway agents can each take a side. Both need multiple representation consents |
| 2 | Who gets "office" alerts and reviews deals today (the deal secretary role)? | DECIDED: One office admin does it all (admin, bank recs, invoicing, billing, agent input, follow-ups, emails, agent questions). She gets office alerts; Prompt 19 is her one screen |
| 3 | Akbar's alert channels for Ask Akbar escalations | DECIDED: SMS + email + app |
| 4 | Is there a written Kingsway policy manual / FAQ to load into Ask Akbar? | DECIDED: No manual yet. Start with RECO + TRESA, plus a forms FAQ (OREA/TRREB forms) drafted by Claude and approved by Akbar |
| 5 | E-signatures: SkySlope DigiSign or built into the app? | DECIDED: SkySlope for client forms, built-in for broker sign-offs |
| 6 | Must the representation agreement be signed before an offer goes out? | Yes, hard block (confirm with Akbar) |
| 7 | Commercial deals in scope now or later? | DECIDED: Later |
| 8 | What did Claude Code already build, and on what stack? | Prompt R finds out |
| 9 | App name for agents and for selling to other brokerages | Placeholder until decided |
| 10 | Log in with TRREB credentials? | Goal: one login. Needs PropTx to approve us as an SSO vendor (ask PropTx). Until then, our own login with TRREB/PropTx and SkySlope as one-tap tiles inside |
