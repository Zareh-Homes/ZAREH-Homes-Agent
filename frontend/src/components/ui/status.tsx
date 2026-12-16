/** The status set, used everywhere: words + colour + icon, never colour alone. */

import { Icon, type IconName } from "./icons.tsx";
import type { Status } from "../../lib/data/types.ts";

export const STATUS: Record<Status, { label: string; icon: IconName; cls: string }> = {
  OVERDUE: { label: "Overdue", icon: "alert", cls: "text-st-overdue bg-st-overdue-bg border-st-overdue/30" },
  DUE_TODAY: { label: "Due today", icon: "clock", cls: "text-st-today bg-st-today-bg border-st-today/30" },
  NEEDS_FIX: { label: "Needs fix", icon: "wrench", cls: "text-st-fix bg-st-fix-bg border-st-fix/30" },
  UNSURE: { label: "Unsure – check", icon: "help", cls: "text-st-unsure bg-st-unsure-bg border-st-unsure/30" },
  WAITING: { label: "Waiting on others", icon: "hourglass", cls: "text-st-waiting bg-st-waiting-bg border-st-waiting/30" },
  IN_REVIEW: { label: "In review", icon: "eye", cls: "text-st-review bg-st-review-bg border-st-review/30" },
  DONE: { label: "Done", icon: "checkCircle", cls: "text-st-done bg-st-done-bg border-st-done/30" },
  UPCOMING: { label: "Coming up", icon: "calendar", cls: "text-st-upcoming bg-st-upcoming-bg border-st-upcoming/30" },
};

export function StatusPill({ status, label, className = "" }: { status: Status; label?: string; className?: string }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-medium leading-none whitespace-nowrap ${s.cls} ${className}`}>
      <Icon name={s.icon} size={16} />
      {label ?? s.label}
    </span>
  );
}

/** The status word in its colour, for a meta line next to a StatusDot. */
export function StatusWord({ status }: { status: Status }) {
  return <span className={`font-semibold ${STATUS[status].cls.split(" ")[0]}`}>{STATUS[status].label}</span>;
}

/** Icon marker for dense rows; always pair it with StatusWord (the word is what screen readers hear). */
export function StatusDot({ status }: { status: Status }) {
  const s = STATUS[status];
  return (
    <span className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full border ${s.cls}`}>
      <Icon name={s.icon} size={18} />
    </span>
  );
}
