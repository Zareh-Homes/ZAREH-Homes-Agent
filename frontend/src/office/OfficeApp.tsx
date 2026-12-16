/**
 * The office admin's desktop app (prototype on sample data). Designed at
 * 1440px; the side nav folds into a scrolling row on tablets.
 */

import { useMemo, type ReactNode } from "react";
import { Routes, useLocation } from "../app/router.tsx";
import { APP_NAME } from "../lib/brand.ts";
import { OfficeDataContext, useOfficeData, type OfficeDataSource } from "../lib/data/office.ts";
import { createOfficeMock } from "../lib/data/office-mock.ts";
import { BrandLogo, SideNav, ToastProvider, brandStyle } from "../components/ui/index.ts";
import { RoleSwitcher } from "../prototype/RoleSwitcher.tsx";
import { OfficeHome } from "./OfficeHome.tsx";
import { ReviewList, ReviewDetail } from "./Review.tsx";
import { TradeRecordScreen } from "./TradeRecord.tsx";
import { BankingScreen, BooksScreen } from "./Money.tsx";
import { AgentsScreen, OfficeInbox, SettingsScreen } from "./People.tsx";

export const OB = "/ui/office";

function Frame({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const brokerage = useOfficeData((s) => s.brokerage(), "brokerage");
  const queue = useOfficeData((s) => s.queue(), "queue-badge");
  const brand = brokerage.status === "ready" ? brokerage.data : null;
  const on = (p: string) => (p === OB ? loc.path === OB : loc.path.startsWith(p));
  const count = (k: string) => (queue.status === "ready" ? queue.data.filter((q) => q.kind === k).length : 0);

  return (
    <div style={brand ? brandStyle(brand.accent) : undefined} className="min-h-screen bg-page text-ink lg:flex">
      <SideNav
        items={[
          { href: OB, label: "Today's queue", icon: "home", active: on(OB), badge: queue.status === "ready" ? queue.data.length : undefined },
          { href: `${OB}/review`, label: "Deal review", icon: "eye", active: on(`${OB}/review`) || on(`${OB}/trade-record`), badge: count("REVIEW") },
          { href: `${OB}/banking`, label: "Banking", icon: "dollar", active: on(`${OB}/banking`) },
          { href: `${OB}/books`, label: "Books", icon: "list", active: on(`${OB}/books`) },
          { href: `${OB}/agents`, label: "Agents", icon: "users", active: on(`${OB}/agents`) },
          { href: `${OB}/inbox`, label: "Office inbox", icon: "inbox", active: on(`${OB}/inbox`), badge: count("EMAIL") },
          { href: `${OB}/settings`, label: "Settings", icon: "building", active: on(`${OB}/settings`) },
        ]}
        footer={<p className="text-sm text-white/70">{APP_NAME} · sample data</p>}
      />
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b border-line bg-card/95 backdrop-blur">
          <div aria-hidden className="h-1 bg-brand" />
          <div className="flex items-center gap-4 px-8 py-3">
            <div className="min-w-0 flex-1">
              {brand && <BrandLogo brokerage={brand} />}
              <p className="text-sm text-ink-2">{APP_NAME} · Office</p>
            </div>
            <span className="hidden rounded-full bg-st-today-bg px-3 py-1.5 text-sm font-medium text-st-today md:inline">Sample data. Nothing is saved or sent, no money moves.</span>
            <RoleSwitcher current="office" />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-8 pb-16 pt-8">{children}</main>
      </div>
    </div>
  );
}

export function OfficeApp() {
  const mode = new URLSearchParams(location.search).get("state");
  const source: OfficeDataSource = useMemo(
    () => createOfficeMock(mode === "loading" || mode === "empty" || mode === "error" ? mode : "normal"),
    [mode],
  );
  return (
    <OfficeDataContext.Provider value={source}>
      <ToastProvider>
        <Frame>
          <Routes
            routes={[
              { path: OB, render: (_, s) => <OfficeHome kind={s.get("kind") ?? "all"} /> },
              { path: `${OB}/review`, render: (_, s) => <ReviewList filter={s.get("filter") ?? "all"} /> },
              { path: `${OB}/review/:id`, render: (p, s) => <ReviewDetail id={p.id!} docId={s.get("doc") ?? undefined} /> },
              { path: `${OB}/trade-record/:id`, render: (p) => <TradeRecordScreen id={p.id!} /> },
              { path: `${OB}/banking`, render: (_, s) => <BankingScreen account={s.get("account") ?? "trust"} /> },
              { path: `${OB}/books`, render: (_, s) => <BooksScreen tab={s.get("tab") ?? "close"} /> },
              { path: `${OB}/agents`, render: () => <AgentsScreen /> },
              { path: `${OB}/inbox`, render: (_, s) => <OfficeInbox id={s.get("id") ?? undefined} /> },
              { path: `${OB}/settings`, render: (_, s) => <SettingsScreen tab={s.get("tab") ?? "profile"} /> },
            ]}
            fallback={<p className="text-base">Nothing here. <a className="underline" href={OB}>Back to the queue</a></p>}
          />
        </Frame>
      </ToastProvider>
    </OfficeDataContext.Provider>
  );
}
