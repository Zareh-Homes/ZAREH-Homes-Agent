/** Office home: ONE prioritised queue. Each item says why it's here and has one action. */

import { navigate } from "../app/router.tsx";
import { useOfficeData, type QueueKind } from "../lib/data/office.ts";
import { dueText } from "../lib/data/status.ts";
import { ButtonLink, Card, Chip, EmptyState, ErrorState, Icon, LoadingState, PageHeader, StatusPill, type IconName } from "../components/ui/index.ts";

export const KIND: Record<QueueKind, { label: string; icon: IconName }> = {
  REVIEW: { label: "Deals to review", icon: "eye" },
  BANK: { label: "Bank exceptions", icon: "dollar" },
  INVOICE: { label: "Invoices", icon: "file" },
  EXPENSE: { label: "Unsure expenses", icon: "help" },
  QUESTION: { label: "Agent questions", icon: "users" },
  EMAIL: { label: "Emails to answer", icon: "mail" },
  MONTH_END: { label: "Month-end", icon: "calendar" },
};

export function OfficeHome({ kind }: { kind: string }) {
  const queue = useOfficeData((s) => s.queue(), "queue");
  if (queue.status === "loading") return <LoadingState label="Loading the queue" />;
  if (queue.status === "error") return <ErrorState message={queue.error} onRetry={queue.reload} />;
  const all = queue.data;
  const shown = kind === "all" ? all : all.filter((q) => q.kind === kind);
  const kinds = [...new Set(all.map((q) => q.kind))];

  return (
    <div>
      <PageHeader title="Today's queue" sub={all.length ? `${all.length} things need the office, most urgent first.` : "Nothing needs the office right now."} />
      {all.length > 0 && (
        <div role="group" aria-label="Show" className="mb-5 flex flex-wrap gap-2">
          <Chip selected={kind === "all"} onClick={() => navigate("/ui/office", { replace: true })}>Everything ({all.length})</Chip>
          {kinds.map((k) => (
            <Chip key={k} selected={kind === k} onClick={() => navigate(`/ui/office?kind=${k}`, { replace: true })}>
              {KIND[k].label} ({all.filter((q) => q.kind === k).length})
            </Chip>
          ))}
        </div>
      )}
      {shown.length === 0 ? (
        <EmptyState title="All clear" icon="checkCircle">New work lands here as agents submit deals and bank files come in.</EmptyState>
      ) : (
        <Card as="section" className="divide-y divide-line overflow-hidden">
          <ol>
            {shown.map((q, i) => (
              <li key={q.id} className="flex items-center gap-4 border-t border-line p-5 first:border-t-0">
                <span className="w-6 shrink-0 text-right text-base font-semibold text-ink-3" aria-label={`Priority ${i + 1}`}>{i + 1}</span>
                <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sunken text-navy"><Icon name={KIND[q.kind].icon} size={22} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink-2">{KIND[q.kind].label}</p>
                  <p className="text-lg font-semibold text-navy">{q.title}</p>
                  <p className="text-base text-ink">{q.why}{q.due && <span className="text-ink-2"> · {dueText(q.due)}</span>}</p>
                </div>
                <StatusPill status={q.status} label={q.statusLabel} />
                <ButtonLink href={q.action.href} variant={i < 3 ? "primary" : "secondary"} className="w-40">{q.action.label}</ButtonLink>
              </li>
            ))}
          </ol>
        </Card>
      )}
    </div>
  );
}
