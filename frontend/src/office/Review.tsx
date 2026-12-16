/** Deal review: the queue of deals, and one deal with the document beside its findings. */

import { useState } from "react";
import { Link, navigate } from "../app/router.tsx";
import { useOfficeData, type Finding, type ReviewDoc } from "../lib/data/office.ts";
import { shortDate } from "../lib/data/status.ts";
import type { Status } from "../lib/data/types.ts";
import {
  Button, ButtonLink, Card, Chip, DataTable, EmptyState, ErrorState, Icon, LoadingState, PageHeader, StatusPill, Td, Textarea, focusRing, useToast,
} from "../components/ui/index.ts";
import { SIDE_LABEL, TYPE_LABEL } from "../agent/labels.ts";

const FILTERS = [["all", "All"], ["closing-soon", "Closing in 14 days"], ["problems", "Has problems"], ["to-review", "Documents to review"]] as const;

function Readiness({ value }: { value: number }) {
  const cls = value >= 90 ? "bg-st-done" : value >= 70 ? "bg-st-today" : "bg-st-overdue";
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="h-2 w-20 overflow-hidden rounded-full bg-sunken"><span className={`block h-full ${cls}`} style={{ width: `${value}%` }} /></span>
      <span className="font-semibold tabular-nums text-navy">{value}%</span>
    </span>
  );
}

export function ReviewList({ filter }: { filter: string }) {
  const deals = useOfficeData((s) => s.reviewDeals(), "review");
  if (deals.status === "loading") return <LoadingState label="Loading deals" />;
  if (deals.status === "error") return <ErrorState message={deals.error} onRetry={deals.reload} />;
  const soon = Date.now() + 14 * 864e5;
  const shown = deals.data.filter((d) =>
    filter === "closing-soon" ? !!d.closingDate && new Date(d.closingDate).getTime() < soon
      : filter === "problems" ? d.problems > 0
      : filter === "to-review" ? d.toReview > 0 : true)
    .sort((a, b) => (a.closingDate ?? "9").localeCompare(b.closingDate ?? "9"));

  return (
    <div>
      <PageHeader title="Deal review" sub="Soonest closing first. Readiness is the share of required items that pass." />
      <div role="group" aria-label="Filter" className="mb-5 flex flex-wrap gap-2">
        {FILTERS.map(([k, l]) => <Chip key={k} selected={filter === k} onClick={() => navigate(`/ui/office/review?filter=${k}`, { replace: true })}>{l}</Chip>)}
      </div>
      {shown.length === 0 ? <EmptyState title="Nothing to review" /> : (
        <DataTable caption="Deals to review" head={["Deal", "Agent", "Closing", "Readiness", "Problems", "Unsure", "To review", ""]}>
          {shown.map((d) => (
            <tr key={d.id}>
              <Td><p className="font-semibold text-navy">{d.address}</p><p className="text-sm text-ink-2">{d.city} · {TYPE_LABEL[d.type]} · {SIDE_LABEL[d.side]}</p></Td>
              <Td>{d.agent}</Td>
              <Td className="whitespace-nowrap">{shortDate(d.closingDate)}</Td>
              <Td><Readiness value={d.readiness} /></Td>
              <Td>{d.problems ? <StatusPill status="NEEDS_FIX" label={`${d.problems} to fix`} /> : <span className="text-ink-2">None</span>}</Td>
              <Td>{d.unsure ? <StatusPill status="UNSURE" label={`${d.unsure} unsure`} /> : <span className="text-ink-2">None</span>}</Td>
              <Td className="tabular-nums">{d.toReview}</Td>
              <Td><ButtonLink href={`/ui/office/review/${d.id}`} variant={d.toReview ? "primary" : "secondary"}>Review</ButtonLink></Td>
            </tr>
          ))}
        </DataTable>
      )}
    </div>
  );
}

const RESULT: Record<Finding["result"], { status: Status; label: string }> = {
  PASS: { status: "DONE", label: "Pass" },
  PROBLEM: { status: "NEEDS_FIX", label: "Problem" },
  UNSURE: { status: "UNSURE", label: "Unsure – check" },
};

/** A stand-in page: the real viewer shows the uploaded PDF. Highlights where a finding points. */
function SamplePage({ doc, page, highlight }: { doc: ReviewDoc; page: number; highlight?: Finding }) {
  return (
    <div className="mx-auto aspect-[8.5/11] w-full max-w-[520px] rounded-md border border-line bg-white p-8 shadow-sm">
      <p className="text-center text-sm font-semibold uppercase tracking-wide text-[rgb(82_81_78)]">{doc.name}</p>
      <p className="text-center text-sm text-[rgb(112_111_106)]">Page {page} of {doc.pages} · sample page</p>
      <div className="mt-6 space-y-2.5" aria-hidden>
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className="block h-2 rounded bg-[rgb(223_226_231)]" style={{ width: `${60 + ((i * 37) % 40)}%` }} />
        ))}
      </div>
      {highlight && (
        <div className={`mt-6 rounded-md border-2 p-3 text-sm ${highlight.result === "PROBLEM" ? "border-st-fix bg-st-fix-bg text-st-fix" : highlight.result === "UNSURE" ? "border-st-unsure bg-st-unsure-bg text-st-unsure" : "border-st-done bg-st-done-bg text-st-done"}`}>
          <Icon name="eye" size={16} className="mr-1 inline" />{highlight.text}
        </div>
      )}
    </div>
  );
}

export function ReviewDetail({ id, docId }: { id: string; docId?: string }) {
  const file = useOfficeData((s) => s.reviewFile(id), `review-${id}`);
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [focus, setFocus] = useState<Finding | undefined>();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  if (file.status === "loading") return <LoadingState label="Loading the deal" />;
  if (file.status === "error") return <ErrorState message={file.error} onRetry={file.reload} />;
  if (!file.data) return <EmptyState title="Deal not found" action={<ButtonLink href="/ui/office/review">Back to deal review</ButtonLink>} />;
  const f = file.data;
  const doc = f.documents.find((d) => d.id === docId) ?? f.documents[0]!;
  const pick = (d: ReviewDoc) => { setPage(1); setFocus(undefined); setRejecting(false); navigate(`/ui/office/review/${f.id}?doc=${d.id}`, { replace: true }); };
  const open = (n: Finding) => { setFocus(n); if (n.page) setPage(n.page); };
  const unsureLeft = doc.findings.some((n) => n.result === "UNSURE");

  return (
    <div>
      <PageHeader
        back={{ href: "/ui/office/review", label: "Deal review" }}
        title={f.address} sub={`${f.city} · ${TYPE_LABEL[f.type]} · ${SIDE_LABEL[f.side]} · ${f.agent} · closing ${shortDate(f.closingDate)}`}
        actions={f.type === "SALE" && <ButtonLink href={`/ui/office/trade-record/${f.id}`} icon="file">Trade record</ButtonLink>}
      />
      <div role="tablist" aria-label="Documents" className="mb-4 flex flex-wrap gap-2">
        {f.documents.map((d) => (
          <button key={d.id} role="tab" aria-selected={d.id === doc.id} type="button" onClick={() => pick(d)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-3 text-base font-medium ${focusRing} ${d.id === doc.id ? "border-primary bg-primary text-primary-on" : "border-line bg-card text-navy hover:bg-sunken"}`}>
            <Icon name="file" size={18} />{d.name}
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <Button icon="chevronLeft" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <span className="text-base text-ink-2">Page {page} of {doc.pages}</span>
            <Button disabled={page >= doc.pages} onClick={() => setPage((p) => p + 1)}>Next<Icon name="chevronRight" size={18} /></Button>
          </div>
          <SamplePage doc={doc} page={page} highlight={focus?.page === page ? focus : undefined} />
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-navy">What we found</h2>
              <StatusPill status={doc.status} />
            </div>
            <ul className="mt-3 space-y-2">
              {doc.findings.map((n) => (
                <li key={n.id} className={`rounded-xl border p-3 ${focus?.id === n.id ? "border-primary" : "border-line"}`}>
                  <StatusPill status={RESULT[n.result].status} label={RESULT[n.result].label} />
                  <p className="mt-2 text-base text-ink">{n.text}</p>
                  {n.page && <button type="button" onClick={() => open(n)} className="mt-1 min-h-11 text-base font-medium text-navy underline underline-offset-2">Show on page {n.page}</button>}
                </li>
              ))}
            </ul>
          </Card>
          <Card className="space-y-3 p-5">
            <h2 className="text-lg font-semibold text-navy">Decision on this document</h2>
            {unsureLeft && <p className="flex items-start gap-2 text-base text-st-unsure"><Icon name="help" size={18} className="mt-0.5" />Look at the unsure item on the page before accepting.</p>}
            {rejecting ? (
              <>
                <Textarea label="What should the agent fix?" value={note} onChange={(e) => setNote(e.target.value)} hint="The agent sees this note and a task on their Today screen." />
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={() => setRejecting(false)}>Cancel</Button>
                  <Button variant="danger" disabled={!note.trim()} onClick={() => { setRejecting(false); setNote(""); toast("Sent back to the agent. Sample only: nothing was saved."); }}>Send back</Button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button icon="x" onClick={() => setRejecting(true)}>Send back</Button>
                <Button variant="primary" icon="check" onClick={() => toast("Accepted. Sample only: nothing was saved.")}>Accept</Button>
              </div>
            )}
          </Card>
          <p className="text-sm text-ink-2"><Link href="/ui/office" className="inline-flex min-h-11 items-center underline">Back to today's queue</Link></p>
        </div>
      </div>
    </div>
  );
}
