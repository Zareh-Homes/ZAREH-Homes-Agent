/** Banking (three accounts, suggested matches, exceptions) and Books (month-end). Records only: no money moves. */

import { useOfficeData, type AccountKey, type BankLine } from "../lib/data/office.ts";
import { shortDate } from "../lib/data/status.ts";
import {
  Banner, Button, Card, ChecklistRow, Confidence, DataTable, EmptyState, ErrorState, LoadingState, MoneyLines, PageHeader, Section, StatusPill, Tabs, Td, cad, useToast,
} from "../components/ui/index.ts";

const ACCOUNTS: [AccountKey, string][] = [["trust", "Real estate trust"], ["commission", "Commission trust"], ["general", "General"]];

function LineRow({ l }: { l: BankLine }) {
  const toast = useToast();
  const sample = "Recorded as matched. Sample only: nothing was saved, no money moved.";
  return (
    <tr>
      <Td className="whitespace-nowrap">{shortDate(l.date)}</Td>
      <Td><span className="font-mono text-sm">{l.description}</span></Td>
      <Td className={`whitespace-nowrap text-right tabular-nums font-semibold ${l.amount < 0 ? "text-ink" : "text-navy"}`}>{l.amount < 0 ? `− ${cad(-l.amount)}` : cad(l.amount)}</Td>
      <Td>
        {l.suggestion ? (
          <div><p className="text-base text-navy">{l.suggestion.label}</p><Confidence value={l.suggestion.confidence} /></div>
        ) : <StatusPill status="NEEDS_FIX" label="No match found" />}
      </Td>
      <Td>
        {l.state === "MATCHED" ? <StatusPill status="DONE" label="Matched" />
          : l.state === "EXCEPTION" ? <Button onClick={() => toast("Sample only: pick a deal or mark it explained.")}>Find a match</Button>
          : <Button variant={l.suggestion && l.suggestion.confidence >= 90 ? "primary" : "secondary"} onClick={() => toast(sample)}>Confirm match</Button>}
      </Td>
    </tr>
  );
}

export function BankingScreen({ account: raw }: { account: string }) {
  const key = (ACCOUNTS.find(([k]) => k === raw)?.[0] ?? "trust") as AccountKey;
  const acct = useOfficeData((s) => s.bankAccount(key), `bank-${key}`);
  const toast = useToast();
  return (
    <div>
      <PageHeader title="Banking" sub="Bank lines with suggested matches. Confirming a match records it; it never moves money." actions={<Button icon="upload" onClick={() => toast("Sample only: bank file import comes with the real data.")}>Import bank file</Button>} />
      <Tabs label="Accounts" current={key} tabs={ACCOUNTS.map(([k, l]) => ({ key: k, label: l, href: `/ui/office/banking?account=${k}` }))} />
      <div className="mt-6">
        {acct.status === "loading" && <LoadingState label="Loading bank lines" />}
        {acct.status === "error" && <ErrorState message={acct.error} onRetry={acct.reload} />}
        {acct.status === "ready" && (() => {
          const a = acct.data;
          const exceptions = a.lines.filter((l) => l.state === "EXCEPTION");
          const rest = a.lines.filter((l) => l.state !== "EXCEPTION");
          return (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="p-5"><p className="text-sm text-ink-2">{a.name} {a.number}</p><p className="mt-1 text-2xl font-semibold tabular-nums text-navy">{cad(a.balance)}</p><p className="text-sm text-ink-2">Balance on the last statement</p></Card>
                <Card className="p-5"><p className="text-sm text-ink-2">Waiting for you to confirm</p><p className="mt-1 text-2xl font-semibold text-navy">{a.lines.filter((l) => l.state === "SUGGESTED").length}</p></Card>
                <Card className="p-5"><p className="text-sm text-ink-2">Exceptions</p><p className="mt-1 text-2xl font-semibold text-navy">{exceptions.length}</p></Card>
              </div>
              {a.lines.length === 0 && <EmptyState icon="dollar" title="No bank lines yet">Import this month's bank file to start matching.</EmptyState>}
              {exceptions.length > 0 && (
                <Section title="Exceptions" count={exceptions.length}>
                  <DataTable caption="Exceptions" head={["Date", "Bank description", "Amount", "Suggested match", ""]}>{exceptions.map((l) => <LineRow key={l.id} l={l} />)}</DataTable>
                </Section>
              )}
              {rest.length > 0 && (
                <Section title="Bank lines" count={rest.length}>
                  <DataTable caption="Bank lines" head={["Date", "Bank description", "Amount", "Suggested match", ""]}>{rest.map((l) => <LineRow key={l.id} l={l} />)}</DataTable>
                </Section>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
}

const BOOK_TABS = [["close", "Month-end close"], ["reconciliation", "Trust reconciliation"], ["pnl", "Profit and loss"], ["hst", "HST worksheet"]] as const;

export function BooksScreen({ tab: raw }: { tab: string }) {
  const tab = BOOK_TABS.find(([k]) => k === raw)?.[0] ?? "close";
  const books = useOfficeData((s) => s.books(), "books");
  const toast = useToast();
  return (
    <div>
      <PageHeader
        title="Books" sub={books.status === "ready" ? books.data.period : undefined}
        actions={<Button icon="file" onClick={() => toast("Sample only: the year-end package comes with the real books.")}>Year-end package</Button>}
      />
      <Tabs label="Books" current={tab} tabs={BOOK_TABS.map(([k, l]) => ({ key: k, label: l, href: `/ui/office/books?tab=${k}` }))} />
      <div className="mt-6">
        {books.status === "loading" && <LoadingState label="Loading the books" />}
        {books.status === "error" && <ErrorState message={books.error} onRetry={books.reload} />}
        {books.status === "ready" && (() => {
          const b = books.data;
          if (tab === "close") return (
            <Card className="divide-y divide-line overflow-hidden">
              {b.closeChecklist.map((c) => <ChecklistRow key={c.id} status={c.status} title={c.title} meta={c.owner} />)}
            </Card>
          );
          if (tab === "reconciliation") return (
            <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
              <Card className="p-6"><h2 className="text-lg font-semibold text-navy">Three-way reconciliation, real estate trust</h2><MoneyLines lines={b.reconciliation} caption="Trust reconciliation" /></Card>
              <div className="space-y-4">
                {b.reconciliationSigned
                  ? <Banner tone="info" title="Signed by the broker" />
                  : <Banner tone="warning" title="Waiting for the broker's signature">The broker signs from their sign-off queue.</Banner>}
                <Button block icon="send" onClick={() => toast("Sample only: sent to the broker's sign-off queue.")}>Send to broker for signature</Button>
              </div>
            </div>
          );
          if (tab === "pnl") {
            const rev = b.pnl.revenue.reduce((s, x) => s + x.amount, 0);
            const exp = b.pnl.expenses.reduce((s, x) => s + x.amount, 0);
            return (
              <Card className="max-w-3xl p-6">
                <MoneyLines caption="Profit and loss" lines={[
                  ...b.pnl.revenue, { label: "Total revenue", amount: rev, kind: "total" },
                  ...b.pnl.expenses.map((e) => ({ ...e, amount: -e.amount, kind: "less" as const })), { label: "Total expenses", amount: -exp, kind: "total" },
                  { label: "Net income", amount: rev - exp, kind: "total" },
                ]} />
                <p className="mt-3 text-sm text-ink-2">Sample figures.</p>
              </Card>
            );
          }
          return (
            <Card className="max-w-3xl p-6">
              <MoneyLines lines={b.hst} caption="HST worksheet" />
              <p className="mt-3 text-sm text-ink-2">Sample figures. Your accountant files the return.</p>
            </Card>
          );
        })()}
      </div>
    </div>
  );
}
