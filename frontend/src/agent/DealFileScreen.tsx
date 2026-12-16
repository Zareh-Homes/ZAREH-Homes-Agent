/** The deal file: header, stage bar, "What's next", then tabs. */

import type { ReactNode } from "react";
import { Link } from "../app/router.tsx";
import { useData, type DealFile, type DealTab, type Status } from "../lib/data/index.ts";
import { countdown, dueText, effectiveStatus, money, shortDate } from "../lib/data/status.ts";
import {
  Banner, Button, ButtonLink, Card, ChecklistRow, ConditionCard, DocumentRow, EmptyState, ErrorState, FileDrop, Icon, LoadingState,
  MoneyCard, PersonCard, Section, StageBar, StatusPill, Tabs, TimelineRow, useToast,
} from "../components/ui/index.ts";
import { BASE, REP_LABEL, SIDE_LABEL, STAGE_LABEL, TYPE_LABEL, address, stagesFor } from "./labels.ts";

const TABS: { key: DealTab; label: string }[] = [
  { key: "checklist", label: "Checklist" }, { key: "conditions", label: "Conditions" }, { key: "money", label: "Money" }, { key: "people", label: "People" },
  { key: "documents", label: "Documents" }, { key: "amendments", label: "Amendments" }, { key: "activity", label: "Activity" },
];
const RANK: Status[] = ["OVERDUE", "DUE_TODAY", "NEEDS_FIX", "UNSURE", "WAITING", "IN_REVIEW", "UPCOMING", "DONE"];
const OWNER = { ME: "You", OFFICE: "Office", CLIENT: "Client", LAWYER: "Lawyer", OTHER_SIDE: "Other side" } as const;

const SAMPLE = "Sample only: nothing was saved or sent.";

export function DealFileScreen({ id, tab: rawTab }: { id: string; tab: string }) {
  const deal = useData((s) => s.deal(id), `deal-${id}`);
  const tab = (TABS.find((t) => t.key === rawTab)?.key ?? "checklist") as DealTab;
  if (deal.status === "loading") return <LoadingState label="Loading deal" />;
  if (deal.status === "error") return <ErrorState message={deal.error} onRetry={deal.reload} />;
  if (!deal.data) return <EmptyState icon="folder" title="Deal not found" action={<ButtonLink href={`${BASE}/deals`}>Back to my deals</ButtonLink>}>It may have been removed, or the link is old.</EmptyState>;
  const d = deal.data;
  const { labels, current } = stagesFor(d);
  const mine = d.checklist
    .filter((c) => c.owner === "ME" && c.status !== "DONE")
    .map((c) => ({ ...c, effective: effectiveStatus(c) }))
    .sort((a, b) => RANK.indexOf(a.effective) - RANK.indexOf(b.effective));
  const problems = d.documents.filter((x) => x.status === "NEEDS_FIX" || x.status === "OVERDUE").length;

  return (
    <div className="space-y-5">
      <Link href={`${BASE}/deals`} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-base font-medium text-navy">
        <Icon name="chevronLeft" size={20} />My deals
      </Link>

      <header>
        <h1 className="text-2xl font-bold leading-tight text-navy">{address(d)}</h1>
        <p className="mt-0.5 text-lg text-ink-2">{d.city} · {d.type === "LEASE" ? `${money(d.price)}/month` : money(d.price)}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-md bg-sunken px-2 py-1 text-sm font-medium text-ink-2">{TYPE_LABEL[d.type]}</span>
          {d.representation === "SINGLE" && <span className="rounded-md bg-sunken px-2 py-1 text-sm font-medium text-ink-2">{SIDE_LABEL[d.side]}</span>}
          {d.representation !== "SINGLE" && (
            <span className="inline-flex items-center gap-1 rounded-md border border-st-unsure/30 bg-st-unsure-bg px-2 py-1 text-sm font-medium text-st-unsure">
              <Icon name="users" size={14} />{REP_LABEL[d.representation]}{d.coAgent ? ` (${d.coAgent.name})` : ""}
            </span>
          )}
          <span className="rounded-md bg-sunken px-2 py-1 text-sm font-medium text-ink-2">{d.tradeNo ?? "Trade # after firm"}</span>
        </div>
      </header>

      <StageBar
        stages={labels} current={current}
        stopped={d.stage === "FELL_THROUGH" ? "Not proceeding. Mutual release is waiting for the broker's signature." : undefined}
      />

      {d.consent === "MISSING" && (
        <Banner tone="critical" title="Consent missing: both clients must sign" icon="shield" action={<ButtonLink href={`${BASE}/deals/${d.id}/documents`} variant="danger">Upload signed consent</ButtonLink>}>
          You act for both sides here. Both clients need to agree to that in writing (multiple representation consent). The deal can't go firm until it's in the file.
        </Banner>
      )}

      {mine.length > 0 && d.stage !== "FELL_THROUGH" && (
        <section aria-labelledby="next" className="rounded-2xl bg-primary p-4 text-primary-on">
          <h2 id="next" className="text-base font-semibold uppercase tracking-wide opacity-90">What's next</h2>
          <ol className="mt-2 space-y-3">
            {mine.slice(0, 3).map((c) => (
              <li key={c.id} className="rounded-xl bg-card p-3 text-ink">
                <div className="flex flex-wrap items-center gap-2"><StatusPill status={c.effective} /><span className="text-sm text-ink-2">{dueText(c.due)}</span></div>
                <p className="mt-2 text-base font-semibold text-navy">{c.title}</p>
                {c.action && <ButtonLink href={`${BASE}/deals/${d.id}/${c.action.tab}`} variant="primary" block className="mt-3">{c.action.label}</ButtonLink>}
              </li>
            ))}
          </ol>
        </section>
      )}

      <Tabs
        label="Deal sections" current={tab}
        tabs={TABS.map((t) => ({ ...t, href: `${BASE}/deals/${d.id}/${t.key}`, badge: t.key === "documents" ? problems : undefined }))}
      />
      <div>{TAB_VIEWS[tab](d)}</div>
    </div>
  );
}

function List({ children }: { children: ReactNode }) {
  return <Card className="divide-y divide-line overflow-hidden">{children}</Card>;
}

function ChecklistTab(d: DealFile) {
  const stages = [...new Set(d.checklist.map((c) => c.stage))];
  if (!stages.length) return <EmptyState title="No checklist yet">It fills in once the offer is uploaded.</EmptyState>;
  return (
    <div className="space-y-6">
      {stages.map((s) => {
        const items = d.checklist.filter((c) => c.stage === s);
        return (
          <Section key={s} title={STAGE_LABEL[s]} count={items.length}>
            <List>
              {items.map((c) => (
                <ChecklistRow
                  key={c.id} status={effectiveStatus(c)} title={c.title}
                  meta={`${OWNER[c.owner]}${c.status === "DONE" ? "" : ` · ${dueText(c.due)}`}`} note={c.note}
                  action={c.owner === "ME" && c.status !== "DONE" && c.action ? <ButtonLink href={`${BASE}/deals/${d.id}/${c.action.tab}`}>{c.action.label}</ButtonLink> : undefined}
                />
              ))}
            </List>
          </Section>
        );
      })}
    </div>
  );
}

function ConditionsTab(d: DealFile) {
  const toast = useToast();
  if (!d.conditions.length) return <EmptyState title="No conditions">This deal has no conditions recorded. If the offer has any, add them so we can track the deadlines.</EmptyState>;
  return (
    <ul className="space-y-3">
      {d.conditions.map((c) => {
        const open = c.state === "OPEN";
        const status: Status = open ? effectiveStatus({ status: "WAITING", due: c.dueAt }) : c.state === "EXPIRED" ? "OVERDUE" : "DONE";
        const label = open ? undefined : c.state === "WAIVED" ? "Waived" : c.state === "FULFILLED" ? "Fulfilled" : "Expired";
        return (
          <li key={c.id}>
            <ConditionCard
              label={c.label} forWhom={c.forWhom} deadline={new Date(c.dueAt).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
              countdown={open ? countdown(c.dueAt) : undefined} status={status} statusLabel={label}
              action={open && <div className="grid grid-cols-2 gap-2"><Button variant="primary" onClick={() => toast(SAMPLE)}>Upload waiver</Button><Button onClick={() => toast(SAMPLE)}>Fulfilled</Button></div>}
            />
          </li>
        );
      })}
    </ul>
  );
}

function MoneyTab(d: DealFile) {
  return (
    <div className="space-y-6">
      <Section title={d.type === "LEASE" ? "Rent deposits" : "Deposits"} count={d.deposits.length}>
        {d.deposits.length ? (
          <ul className="space-y-3">
            {d.deposits.map((p) => (
              <li key={p.id}>
                <MoneyCard
                  label={p.label} amount={money(p.amount)} sub={`${p.holder} · due ${shortDate(p.dueAt)}`}
                  status={p.state === "RECEIVED" ? "DONE" : p.state === "LATE" ? "OVERDUE" : effectiveStatus({ status: "WAITING", due: p.dueAt })}
                  statusLabel={p.state === "RECEIVED" ? "Received" : undefined}
                />
              </li>
            ))}
          </ul>
        ) : <EmptyState icon="dollar" title="No deposits recorded" />}
      </Section>
      <Section title="Commission">
        <Card className="divide-y divide-line">
          {d.commission.length ? d.commission.map((c) => (
            <div key={c.label} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2 text-base"><span className="text-ink-2">{c.label}</span><span className="text-right font-semibold text-navy">{c.value}</span></div>
          )) : <p className="p-4 text-base text-ink-2">Not entered yet.</p>}
        </Card>
        <p className="text-sm text-ink-2">For reference. The office works out your payout on the trade record.</p>
      </Section>
    </div>
  );
}

function PeopleTab(d: DealFile) {
  const toast = useToast();
  if (!d.people.length) return <EmptyState icon="users" title="No people added yet" />;
  return (
    <ul className="space-y-3">
      {d.people.map((p) => (
        <li key={p.id}>
          <PersonCard {...p} action={p.missing ? <Button variant="primary" block icon="plus" onClick={() => toast(SAMPLE)}>Add {p.role.toLowerCase()}</Button> : undefined} />
        </li>
      ))}
    </ul>
  );
}

function DocumentsTab(d: DealFile) {
  const toast = useToast();
  return (
    <div className="space-y-4">
      <FileDrop label="Add a document" onFiles={(f) => toast(`Got ${f[0]?.name ?? "the file"}. ${SAMPLE}`)} />
      {d.documents.length ? (
        <List>
          {d.documents.map((x) => (
            <DocumentRow
              key={x.id} name={x.name} pages={x.pages} status={x.status} flags={x.flags}
              meta={x.uploadedAt ? `Uploaded ${shortDate(x.uploadedAt)}` : x.required ? "Required" : undefined}
              action={(x.status === "NEEDS_FIX" || !x.uploadedAt) && <Button icon="upload" onClick={() => toast(SAMPLE)}>{x.uploadedAt ? "Upload corrected copy" : "Upload"}</Button>}
            />
          ))}
        </List>
      ) : <EmptyState icon="file" title="No documents yet">Upload the signed offer to get started.</EmptyState>}
    </div>
  );
}

function AmendmentsTab(d: DealFile) {
  if (!d.amendments.length) return <EmptyState icon="history" title="No amendments">Changes to price, dates or deposits show here with the old and new values.</EmptyState>;
  return (
    <List>
      {d.amendments.map((a) => (
        <div key={a.id} className="p-4">
          <p className="text-base font-semibold text-navy">{a.field}</p>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-base">
            <span className="text-ink-2 line-through">{a.from}</span><Icon name="arrowRight" size={16} className="text-ink-3" /><span className="font-medium text-navy">{a.to}</span>
          </p>
          <p className="mt-1 text-sm text-ink-2">{a.by} · {shortDate(a.date)}</p>
        </div>
      ))}
    </List>
  );
}

function ActivityTab(d: DealFile) {
  if (!d.activity.length) return <EmptyState icon="activity" title="No activity yet" />;
  return <Card><ul className="divide-y divide-line">{d.activity.map((e) => <TimelineRow key={e.id} who={e.who} text={e.text} when={shortDate(e.at)} />)}</ul></Card>;
}

const TAB_VIEWS: Record<DealTab, (d: DealFile) => ReactNode> = {
  checklist: (d) => <ChecklistTab {...d} />,
  conditions: (d) => <ConditionsTab {...d} />,
  money: (d) => <MoneyTab {...d} />,
  people: (d) => <PeopleTab {...d} />,
  documents: (d) => <DocumentsTab {...d} />,
  amendments: (d) => <AmendmentsTab {...d} />,
  activity: (d) => <ActivityTab {...d} />,
};
