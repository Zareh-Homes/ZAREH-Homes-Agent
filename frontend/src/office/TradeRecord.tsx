/** Trade record sheet with the maths line by line, and the invoice preview. */

import { useState } from "react";
import { useOfficeData } from "../lib/data/office.ts";
import { shortDate } from "../lib/data/status.ts";
import { Banner, Button, ButtonLink, Card, ConfirmDialog, EmptyState, ErrorState, LoadingState, MoneyLines, PageHeader, StatusPill, cad, useToast } from "../components/ui/index.ts";
import { SIDE_LABEL } from "../agent/labels.ts";

export function TradeRecordScreen({ id }: { id: string }) {
  const tr = useOfficeData((s) => s.tradeRecord(id), `trade-${id}`);
  const brokerage = useOfficeData((s) => s.brokerage(), "brokerage");
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  if (tr.status === "loading") return <LoadingState label="Loading the trade record" />;
  if (tr.status === "error") return <ErrorState message={tr.error} onRetry={tr.reload} />;
  if (!tr.data) return <EmptyState title="No trade record for this deal yet" action={<ButtonLink href="/ui/office/review">Back to deal review</ButtonLink>}>It's prepared once the deal is firm.</EmptyState>;
  const t = tr.data;
  const inv = t.invoice;
  const total = inv.lines.reduce((s, l) => s + l.amount, 0);

  return (
    <div>
      <PageHeader
        back={{ href: `/ui/office/review/${t.dealId}`, label: "Deal review" }}
        title={`Trade record ${t.tradeNo}`} sub={`${t.address} · ${SIDE_LABEL[t.side]} · ${t.agent} · closing ${shortDate(t.closingDate)}`}
      />
      <div className="mb-6"><Banner tone="info" title="Sample figures">Shows how each line is worked out. Real amounts come from the commission engine and the agent's plan.</Banner></div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-navy">Commission and HST</h2>
          <MoneyLines lines={t.brokerageLines} caption="Commission and HST" />
        </Card>
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-navy">Agent payout</h2>
          <MoneyLines lines={t.agentLines} caption="Agent payout" />
          <p className="mt-3 text-sm text-ink-2">A payout is a record for the broker to approve. It's paid from the bank portal, not from here.</p>
        </Card>
      </div>

      <section aria-labelledby="inv" className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 id="inv" className="text-xl font-semibold text-navy">Invoice preview</h2>
          <div className="flex items-center gap-3">
            <StatusPill status="IN_REVIEW" label="Draft" />
            <Button variant="primary" icon="send" onClick={() => setConfirm(true)}>Send invoice</Button>
          </div>
        </div>
        <Card className="mx-auto max-w-3xl p-10">
          <div className="flex justify-between gap-6">
            <div>
              <p className="text-xl font-bold text-navy">{brokerage.status === "ready" ? brokerage.data.name : ""}</p>
              <p className="text-base text-ink-2">HST # {inv.hstNumber}</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-navy">Invoice</p>
              <p className="text-base text-ink-2">{inv.number}</p>
              <p className="text-base text-ink-2">{shortDate(inv.date)}</p>
            </div>
          </div>
          <div className="mt-8">
            <p className="text-sm font-semibold uppercase tracking-wide text-ink-2">Bill to</p>
            {inv.billTo.map((l) => <p key={l} className="text-base text-ink">{l}</p>)}
          </div>
          <table className="mt-8 w-full text-base">
            <caption className="sr-only">Invoice lines</caption>
            <thead className="border-b-2 border-navy/70 text-left text-sm text-ink-2"><tr><th scope="col" className="py-2">Description</th><th scope="col" className="py-2 text-right">Amount</th></tr></thead>
            <tbody className="divide-y divide-line">
              {inv.lines.map((l) => <tr key={l.label}><td className="py-3">{l.label}</td><td className="py-3 text-right tabular-nums">{cad(l.amount)}</td></tr>)}
              <tr className="border-t-2 border-navy/70 font-semibold text-navy"><td className="py-3">Total due</td><td className="py-3 text-right tabular-nums">{cad(total)}</td></tr>
            </tbody>
          </table>
          <p className="mt-6 text-sm text-ink-2">Trade {t.tradeNo} · {t.address} · closing {shortDate(t.closingDate)}</p>
        </Card>
      </section>

      <ConfirmDialog
        open={confirm} title="Send this invoice?" confirmLabel="Send"
        onCancel={() => setConfirm(false)}
        onConfirm={() => { setConfirm(false); toast("Not sent: this is sample data. In the live app it goes out by email once approved."); }}
      >
        It goes to {inv.billTo[0]} for {cad(total)}. This prototype doesn't send anything.
      </ConfirmDialog>
    </div>
  );
}
