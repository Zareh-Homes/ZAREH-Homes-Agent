# Prompt UI – Part 2: office admin screens

Clickable prototype on sample data (fictional names, addresses and amounts). Nothing is saved, nothing is sent, no money moves:
"Confirm match", "Send invoice", "Approve and send" and "Send back" only show a message in this prototype.
Designed at 1440px; the side nav folds into a scrolling row on tablets (checked at 1024px). Screenshots: `docs/screens/ui-part2/`.

Run it: `cd frontend && npm run dev`. Switch views with the role menu (top right): Agent / Office admin.

| Screen | URL |
|---|---|
| Today's queue (one prioritised list, filter by kind) | `/ui/office` (`?kind=REVIEW`, `BANK`, `INVOICE`, `EXPENSE`, `QUESTION`, `EMAIL`, `MONTH_END`) |
| Deal review list (readiness, filters) | `/ui/office/review` (`?filter=closing-soon`, `problems`, `to-review`) |
| Deal review: document beside findings, accept / send back | `/ui/office/review/d1`, `/ui/office/review/d2` (unsure item) |
| Trade record (maths line by line) + invoice preview | `/ui/office/trade-record/d2` |
| Banking: three accounts, suggested matches, exceptions | `/ui/office/banking?account=trust` (`commission`, `general`) |
| Books: month-end, trust reconciliation, P&L, HST | `/ui/office/books` (`?tab=reconciliation`, `pnl`, `hst`) |
| Agents: onboarding, balances, RECO and insurance expiry | `/ui/office/agents` |
| Office inbox: emails matched to deals, drafted replies | `/ui/office/inbox` (`?id=e2`) |
| Settings | `/ui/office/settings` (`?tab=fees`, `checklists`, `reminders`, `skyslope`, `akbar`) |
| Loading / error / empty states | add `?state=loading`, `?state=error`, `?state=empty` |

## Where things live

- `frontend/src/lib/data/office.ts`: office types, the `OfficeDataSource` interface and `useOfficeData`. `office-mock.ts` is the sample implementation.
- `frontend/src/office/`: the office screens. `frontend/src/prototype/`: the role switcher and the agent/office switch.
- The trade-record amounts in the mock are worked out only to show the layout. The real maths stays in `commission-engine/` and the backend.
