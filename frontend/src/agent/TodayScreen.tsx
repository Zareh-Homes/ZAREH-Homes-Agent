/** Home "Today": what needs me, most urgent first, one action each. My numbers below. */

import { useData, type Task } from "../lib/data/index.ts";
import { dueText, money } from "../lib/data/status.ts";
import { ButtonLink, Card, ChecklistRow, EmptyState, ErrorState, Icon, LoadingState, Section, StatTile, StatusPill } from "../components/ui/index.ts";
import { Link } from "../app/router.tsx";
import { BASE } from "./labels.ts";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

export function TaskList({ tasks }: { tasks: Task[] }) {
  return (
    <Card as="section" className="divide-y divide-line overflow-hidden">
      {tasks.map((t) => (
        <ChecklistRow
          key={t.id}
          status={t.effective}
          title={t.title}
          meta={<><Link href={`${BASE}/deals/${t.dealId}`} className="inline-flex min-h-11 items-center font-medium text-navy underline underline-offset-2">{t.dealAddress}</Link> · {dueText(t.due)}</>}
          note={t.note}
          action={
            t.action && (
              <div className="flex flex-wrap items-center gap-2">
                <ButtonLink href={`${BASE}/deals/${t.dealId}/${t.action.tab}`} variant={t.effective === "OVERDUE" || t.effective === "DUE_TODAY" ? "primary" : "secondary"}>
                  {t.action.label}
                </ButtonLink>
                {t.effective !== t.status && t.status !== "UPCOMING" && <StatusPill status={t.status} />}
              </div>
            )
          }
        />
      ))}
    </Card>
  );
}

export function TodayScreen() {
  const today = useData((s) => s.today(), "today");
  if (today.status === "loading") return <LoadingState label="Loading today" />;
  if (today.status === "error") return <ErrorState message={today.error} onRetry={today.reload} />;
  const { greetingName, overdue, dueToday, comingUp, numbers } = today.data;
  const need = overdue.length + dueToday.length;

  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-2xl font-bold text-navy">{greeting()}, {greetingName}</h1>
        <p className="mt-1 text-lg text-ink-2">
          {need === 0 ? "Nothing needs you today." : <><strong className="text-navy">{need} {need === 1 ? "thing needs" : "things need"} you today.</strong> Start at the top.</>}
        </p>
      </div>

      {need === 0 && comingUp.length === 0 && (
        <EmptyState title="You're all caught up" action={<ButtonLink href={`${BASE}/new`} variant="primary" icon="plus">Start a deal</ButtonLink>}>
          New to-dos show up here as your deals move.
        </EmptyState>
      )}
      {overdue.length > 0 && <Section title="Overdue" count={overdue.length}><TaskList tasks={overdue} /></Section>}
      {dueToday.length > 0 && <Section title="Due today" count={dueToday.length}><TaskList tasks={dueToday} /></Section>}
      {comingUp.length > 0 && (
        <Section title="Coming up" count={comingUp.length} action={<Link href={`${BASE}/tasks`} className="inline-flex min-h-11 items-center text-base font-medium text-navy underline underline-offset-2">All tasks</Link>}>
          <TaskList tasks={comingUp} />
        </Section>
      )}

      <Section title="My numbers" action={<span className="text-sm text-ink-2">This year</span>}>
        <div className="grid grid-cols-2 gap-3">
          <StatTile label="Trades" value={String(numbers.tradesThisYear)} />
          <StatTile label="Closed GCI" value={money(numbers.closedGci)} sub="Before split and fees" />
          <StatTile label="GCI in pipeline" value={money(numbers.pipelineGci)} sub="Open deals" />
          <StatTile label="Paid to me" value={money(numbers.paidToMe)} />
        </div>
      </Section>

      <Section title="Shortcuts">
        <div className="grid grid-cols-3 gap-2">
          {[["building", "TRREB / PropTx"], ["folder", "SkySlope"], ["sparkle", "Ask Akbar"]].map(([icon, label]) => (
            <div key={label} className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-card p-2 text-center" aria-disabled>
              <Icon name={icon as "folder"} size={22} className="text-navy" />
              <span className="text-sm font-medium text-navy">{label}</span>
              <span className="text-sm text-ink-2">Coming soon</span>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
