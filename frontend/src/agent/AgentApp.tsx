/**
 * The agent's phone app (prototype on sample data). Designed at 390px; works
 * wider. Everything reads through the data layer in lib/data.
 */

import { useMemo, type ReactNode } from "react";
import { Routes, navigate, useLocation } from "../app/router.tsx";
import { APP_NAME } from "../lib/brand.ts";
import { DataContext, useData, type AgentDataSource } from "../lib/data/index.ts";
import { createMockData } from "../lib/data/mock.ts";
import { BottomTabBar, BrandLogo, ToastProvider, brandStyle, focusRing } from "../components/ui/index.ts";
import { BASE } from "./labels.ts";
import { TodayScreen } from "./TodayScreen.tsx";
import { DealsScreen } from "./DealsScreen.tsx";
import { DealFileScreen } from "./DealFileScreen.tsx";
import { NewDealWizard } from "./NewDealWizard.tsx";
import { TasksScreen } from "./TasksScreen.tsx";
import { InboxScreen, ThreadScreen } from "./InboxScreen.tsx";

function Frame({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const brokerage = useData((s) => s.brokerage(), "brokerage");
  const today = useData((s) => s.today(), `today-badge-${loc.path}`);
  const threads = useData((s) => s.threads(), `threads-badge-${loc.path}`);
  const needYou = today.status === "ready" ? today.data.overdue.length + today.data.dueToday.length : 0;
  const unread = threads.status === "ready" ? threads.data.filter((t) => t.unread).length : 0;
  const on = (p: string) => (p === BASE ? loc.path === BASE : loc.path.startsWith(p));
  const brand = brokerage.status === "ready" ? brokerage.data : null;

  return (
    <div style={brand ? brandStyle(brand.accent) : undefined} className="min-h-screen bg-page text-ink">
      <header className="sticky top-0 z-20 border-b border-line bg-card/95 backdrop-blur">
        <div aria-hidden className="h-1 bg-brand" />
        <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-2">
          <div className="min-w-0 flex-1">
            {brand && <BrandLogo brokerage={brand} />}
            <p className="text-sm text-ink-2">{APP_NAME}</p>
          </div>
          <label className="sr-only" htmlFor="role">View as (demo)</label>
          <select
            id="role" defaultValue="agent" onChange={(e) => e.target.value === "agent" && navigate(BASE)}
            className={`min-h-11 rounded-xl border border-line bg-card px-3 text-base font-medium text-navy ${focusRing}`}
          >
            <option value="agent">Agent</option>
            <option value="office" disabled>Office admin (next)</option>
            <option value="broker" disabled>Broker (next)</option>
          </select>
        </div>
        <p className="bg-st-today-bg px-4 py-1 text-center text-sm font-medium text-st-today">Sample data. Nothing is saved or sent.</p>
      </header>
      <main className="mx-auto max-w-xl px-4 pb-32 pt-5">{children}</main>
      <BottomTabBar
        items={[
          { href: BASE, label: "Today", icon: "home", active: on(BASE), badge: needYou },
          { href: `${BASE}/deals`, label: "Deals", icon: "folder", active: on(`${BASE}/deals`) },
          { href: `${BASE}/new`, label: "Start a deal", icon: "plus", active: on(`${BASE}/new`), primary: true },
          { href: `${BASE}/tasks`, label: "Tasks", icon: "tasks", active: on(`${BASE}/tasks`) },
          { href: `${BASE}/inbox`, label: "Inbox", icon: "inbox", active: on(`${BASE}/inbox`), badge: unread },
        ]}
      />
    </div>
  );
}

export function AgentApp() {
  const mode = new URLSearchParams(location.search).get("state");
  const source: AgentDataSource = useMemo(
    () => createMockData(mode === "loading" || mode === "empty" || mode === "error" ? mode : "normal"),
    [mode],
  );
  return (
    <DataContext.Provider value={source}>
      <ToastProvider>
        <Frame>
          <Routes
            routes={[
              { path: BASE, render: () => <TodayScreen /> },
              { path: `${BASE}/deals`, render: (_, s) => <DealsScreen filter={s.get("filter") ?? "active"} q={s.get("q") ?? ""} /> },
              { path: `${BASE}/deals/:id`, render: (p) => <DealFileScreen id={p.id!} tab="checklist" /> },
              { path: `${BASE}/deals/:id/:tab`, render: (p) => <DealFileScreen id={p.id!} tab={p.tab!} /> },
              { path: `${BASE}/new`, render: (_, s) => <NewDealWizard initialStep={s.get("step") ?? undefined} preset={s.get("preset") ?? undefined} /> },
              { path: `${BASE}/tasks`, render: (_, s) => <TasksScreen show={s.get("show") === "done" ? "done" : "open"} /> },
              { path: `${BASE}/inbox`, render: () => <InboxScreen /> },
              { path: `${BASE}/inbox/:id`, render: (p) => <ThreadScreen id={p.id!} /> },
            ]}
            fallback={<p className="text-base">Nothing here. <a className="underline" href={BASE}>Back to Today</a></p>}
          />
        </Frame>
      </ToastProvider>
    </DataContext.Provider>
  );
}
