/** Tasks: everything I owe across my deals. Tick one off, with undo. */

import { useState } from "react";
import { Link, navigate } from "../app/router.tsx";
import { useData, useSource, type Task } from "../lib/data/index.ts";
import { dueText } from "../lib/data/status.ts";
import { ButtonLink, Card, Chip, EmptyState, ErrorState, Icon, LoadingState, StatusDot, StatusWord, focusRing, useToast } from "../components/ui/index.ts";
import { BASE } from "./labels.ts";

export function TasksScreen({ show }: { show: "open" | "done" }) {
  const source = useSource();
  const toast = useToast();
  const [version, setVersion] = useState(0);
  const tasks = useData((s) => s.tasks(), `tasks-${version}`);

  const toggle = async (t: Task, done: boolean) => {
    await source.setTaskDone(t.id, done);
    setVersion((v) => v + 1);
    if (done) toast(`Marked done: ${t.title}`, () => { void source.setTaskDone(t.id, false).then(() => setVersion((v) => v + 1)); });
  };

  const list = tasks.status === "ready" ? tasks.data.filter((t) => (show === "done" ? t.effective === "DONE" : t.effective !== "DONE")) : [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-navy">Tasks</h1>
      <div role="group" aria-label="Show" className="flex gap-2">
        <Chip selected={show === "open"} onClick={() => navigate(`${BASE}/tasks`, { replace: true })}>To do</Chip>
        <Chip selected={show === "done"} onClick={() => navigate(`${BASE}/tasks?show=done`, { replace: true })}>Done</Chip>
      </div>
      {tasks.status === "loading" && <LoadingState label="Loading tasks" />}
      {tasks.status === "error" && <ErrorState message={tasks.error} onRetry={tasks.reload} />}
      {tasks.status === "ready" && list.length === 0 && (
        <EmptyState title={show === "done" ? "Nothing done yet" : "No tasks. Nice."}>{show === "done" ? "Tasks you finish show up here." : "New ones appear as your deals move."}</EmptyState>
      )}
      {list.length > 0 && (
        <Card className="divide-y divide-line overflow-hidden">
          {list.map((t) => (
            <div key={t.id} className="flex gap-3 p-4">
              <StatusDot status={t.effective} />
              <div className="min-w-0 flex-1">
                <p className={`text-base font-medium ${t.effective === "DONE" ? "text-ink-2 line-through" : "text-navy"}`}>{t.title}</p>
                <p className="mt-0.5 text-sm text-ink-2">
                  <StatusWord status={t.effective} /> · <Link href={`${BASE}/deals/${t.dealId}`} className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-2">{t.dealAddress}</Link>{t.effective === "DONE" ? "" : ` · ${dueText(t.due)}`}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {t.action && t.effective !== "DONE" && <ButtonLink href={`${BASE}/deals/${t.dealId}/${t.action.tab}`} variant={t.effective === "OVERDUE" || t.effective === "DUE_TODAY" ? "primary" : "secondary"}>{t.action.label}</ButtonLink>}
                  <button
                    type="button" onClick={() => void toggle(t, t.effective !== "DONE")}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 text-base font-medium text-navy hover:bg-sunken ${focusRing}`}
                  >
                    <Icon name={t.effective === "DONE" ? "history" : "check"} size={18} />{t.effective === "DONE" ? "Reopen" : "Mark done"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
