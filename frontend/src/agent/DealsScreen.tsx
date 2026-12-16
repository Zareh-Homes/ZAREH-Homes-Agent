/** My deals: filter chips + search. */

import { useState } from "react";
import { navigate } from "../app/router.tsx";
import { useData, type DealFilter } from "../lib/data/index.ts";
import { dueText, money, shortDate } from "../lib/data/status.ts";
import { ButtonLink, Chip, DealCard, EmptyState, ErrorState, LoadingState, SearchInput } from "../components/ui/index.ts";
import { BASE, SIDE_LABEL, STAGE_LABEL, TYPE_LABEL, address } from "./labels.ts";

const FILTERS: [DealFilter, string][] = [
  ["active", "Active"], ["conditional", "Conditional"], ["firm", "Firm"], ["closing-soon", "Closing soon"], ["closed", "Closed"], ["fell-through", "Fell through"], ["all", "All"],
];

export function DealsScreen({ filter: raw, q: initialQ }: { filter: string; q: string }) {
  const filter = (FILTERS.find(([k]) => k === raw)?.[0] ?? "active") as DealFilter;
  const [q, setQ] = useState(initialQ);
  const deals = useData((s) => s.deals(filter), `deals-${filter}`);
  const shown = deals.status === "ready"
    ? deals.data.filter((d) => !q || `${d.address} ${d.city} ${d.tradeNo ?? ""}`.toLowerCase().includes(q.toLowerCase()))
    : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-navy">My deals</h1>
        <ButtonLink href={`${BASE}/new`} variant="primary" icon="plus">Start</ButtonLink>
      </div>
      <SearchInput label="Search address or trade #" value={q} onChange={(e) => setQ(e.target.value)} />
      <div role="group" aria-label="Filter deals" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {FILTERS.map(([key, label]) => (
          <Chip key={key} selected={key === filter} onClick={() => navigate(`${BASE}/deals?filter=${key}`, { replace: true })}>{label}</Chip>
        ))}
      </div>

      {deals.status === "loading" && <LoadingState label="Loading deals" />}
      {deals.status === "error" && <ErrorState message={deals.error} onRetry={deals.reload} />}
      {deals.status === "ready" && shown.length === 0 && (
        <EmptyState icon="folder" title={q ? "No deals match" : "No deals here"}>
          {q ? "Try part of the street name." : "Deals show up here when they reach this stage."}
        </EmptyState>
      )}
      <ul className="space-y-3">
        {shown.map((d) => (
          <li key={d.id}>
            <DealCard
              href={`${BASE}/deals/${d.id}`}
              address={address(d)}
              city={`${d.city} · ${d.type === "LEASE" ? `${money(d.price)}/month` : money(d.price)}`}
              tags={[TYPE_LABEL[d.type], SIDE_LABEL[d.side], STAGE_LABEL[d.stage], ...(d.tradeNo ? [d.tradeNo] : [])]}
              status={d.consent === "MISSING" ? "OVERDUE" : d.nextUp?.status ?? "DONE"}
              statusLabel={d.consent === "MISSING" ? "Consent missing" : d.nextUp ? undefined : "Nothing due"}
              next={d.nextUp ? `Next: ${d.nextUp.title} · ${dueText(d.nextUp.due)}` : undefined}
              closing={d.closingDate ? `${d.type === "LEASE" ? "Starts" : "Closes"} ${shortDate(d.closingDate)}` : undefined}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
