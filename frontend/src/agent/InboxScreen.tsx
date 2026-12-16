/** Inbox: messages from the office, each tied to a deal. Replies go to the office only. */

import { useState } from "react";
import { Link } from "../app/router.tsx";
import { useData, useSource } from "../lib/data/index.ts";
import { shortDate } from "../lib/data/status.ts";
import { Button, ButtonLink, Card, EmptyState, ErrorState, Icon, LoadingState, Textarea, focusRing } from "../components/ui/index.ts";
import { BASE } from "./labels.ts";

const when = (iso: string) => {
  const d = new Date(iso);
  return Date.now() - d.getTime() < 864e5 ? d.toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit" }) : shortDate(iso);
};

export function InboxScreen() {
  const threads = useData((s) => s.threads(), "threads");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Inbox</h1>
      <p className="text-base text-ink-2">Messages from the office about your deals.</p>
      {threads.status === "loading" && <LoadingState label="Loading messages" />}
      {threads.status === "error" && <ErrorState message={threads.error} onRetry={threads.reload} />}
      {threads.status === "ready" && threads.data.length === 0 && <EmptyState icon="inbox" title="No messages">When the office needs something, it shows up here.</EmptyState>}
      {threads.status === "ready" && threads.data.length > 0 && (
        <Card as="section" className="divide-y divide-line overflow-hidden">
          {threads.data.map((t) => {
            const last = t.messages[t.messages.length - 1]!;
            return (
              <Link key={t.id} href={`${BASE}/inbox/${t.id}`} className={`flex gap-3 p-4 hover:bg-sunken ${focusRing}`}>
                <span className="mt-2 flex w-3 shrink-0 justify-center">
                  {t.unread && <span className="size-3 rounded-full bg-brand"><span className="sr-only">Unread</span></span>}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className={`truncate text-base ${t.unread ? "font-bold text-navy" : "font-medium text-navy"}`}>{t.subject}</span>
                    <span className="shrink-0 text-sm text-ink-2">{when(last.at)}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1 text-sm font-medium text-ink-2"><Icon name="home" size={14} />{t.dealAddress}</span>
                  <span className="mt-1 line-clamp-2 block text-base text-ink">{last.from}: {last.text}</span>
                </span>
              </Link>
            );
          })}
        </Card>
      )}
    </div>
  );
}

export function ThreadScreen({ id }: { id: string }) {
  const source = useSource();
  const [version, setVersion] = useState(0);
  const [text, setText] = useState("");
  const thread = useData((s) => s.thread(id), `thread-${id}-${version}`);
  if (thread.status === "loading") return <LoadingState label="Loading conversation" />;
  if (thread.status === "error") return <ErrorState message={thread.error} onRetry={thread.reload} />;
  if (!thread.data) return <EmptyState icon="inbox" title="Message not found" action={<ButtonLink href={`${BASE}/inbox`}>Back to inbox</ButtonLink>} />;
  const t = thread.data;
  const send = async () => {
    if (!text.trim()) return;
    await source.sendToOffice(t.id, text.trim());
    setText("");
    setVersion((v) => v + 1);
  };
  return (
    <div className="space-y-4">
      <Link href={`${BASE}/inbox`} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-base font-medium text-navy"><Icon name="chevronLeft" size={20} />Inbox</Link>
      <div>
        <h1 className="text-2xl font-bold text-navy">{t.subject}</h1>
        <Link href={`${BASE}/deals/${t.dealId}`} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-base font-medium text-navy underline underline-offset-2"><Icon name="home" size={18} />{t.dealAddress}</Link>
      </div>
      <ol className="space-y-3">
        {t.messages.map((m) => (
          <li key={m.id} className={`flex ${m.fromOffice ? "justify-start" : "justify-end"}`}>
            <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${m.fromOffice ? "rounded-bl-md border border-line bg-card text-ink" : "rounded-br-md bg-primary text-primary-on"}`}>
              <p className="text-sm font-semibold opacity-80">{m.from}</p>
              <p className="mt-1 text-base">{m.text}</p>
              <p className="mt-1 text-sm opacity-70">{when(m.at)}</p>
            </div>
          </li>
        ))}
      </ol>
      <div className="space-y-2 rounded-2xl border border-line bg-card p-4">
        <Textarea label="Reply to the office" value={text} onChange={(e) => setText(e.target.value)} hint="Goes to the office only. Never to your client." />
        <Button variant="primary" block icon="send" onClick={() => void send()} disabled={!text.trim()}>Send to office</Button>
      </div>
    </div>
  );
}
