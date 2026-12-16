# Prompt UI – Part 1: agent phone screens

Clickable prototype on sample data (fictional names and addresses only). Nothing is saved to a server, nothing is sent to anyone, no money moves.
Designed at 390px. Screenshots: `docs/screens/ui-part1/`.

Run it: `cd frontend && npm run dev`, then open the links below (they exist in a dev build, or one built with `VITE_ENABLE_DEMO=true`, never otherwise).

| Screen | URL |
|---|---|
| Today | `/ui/agent` |
| Deals list (filters: active, conditional, firm, closing-soon, closed, fell-through, all) | `/ui/agent/deals?filter=active` |
| Deal file (tabs: checklist, conditions, money, people, documents, amendments, activity) | `/ui/agent/deals/d1/checklist` |
| Deal: both sides, consent missing (red banner) | `/ui/agent/deals/d3` |
| Deal: fell through | `/ui/agent/deals/d8` |
| Start a deal wizard | `/ui/agent/new` (jump in: `?preset=both&step=side`, `?preset=both-two&step=who`, `?preset=filled&step=review`) |
| Tasks | `/ui/agent/tasks` (`?show=done`) |
| Inbox / one conversation | `/ui/agent/inbox`, `/ui/agent/inbox/t1` |
| Loading / error / empty states | add `?state=loading`, `?state=error`, `?state=empty` to any URL |

Sample deals: d1 resale buyer (financing due in ~20 h), d2 resale seller (firm, closing in 6 days, buyer's lawyer missing),
d3 both sides one agent (consent missing), d4 both sides two agents, d5 pre-con buyer, d6 lease tenant (first + last received),
d7 lease landlord (Standard Form of Lease pending), d8 fell through (mutual release awaiting broker).

## Where things live

- `frontend/src/lib/brand.ts`: the app name (`APP_NAME = "Deal Desk"`), one constant.
- `frontend/src/lib/data/`: typed data layer. `index.ts` is the `AgentDataSource` interface and `useData` hook; `mock.ts` is the sample implementation; the real API implements the same interface later.
- `frontend/src/components/ui/`: the shared design system (status pill/word/dot, buttons, fields, chips, choice cards, file + camera upload, stage bar, checklist row, deal/person/money/condition cards, document row, tabs, progress bar, bottom tab bar, banners, loading/empty/error states, toast with undo, confirm dialog, brand logo). Part 2 added the desktop pieces (`desktop.tsx`: side nav, page header, money lines, confidence, data table); Part 3 adds the signature pad and chat bubble.
- `frontend/src/agent/`: the agent screens.
- Brokerage branding comes from brokerage settings (mock: `BROKERAGE` in `mock.ts`). Logos are read from
  `frontend/public/brokerages/kingsway/logo-full.png` and `logo-mark.png`; until those files exist the brokerage name shows in text.
