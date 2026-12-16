/** Pure helpers: effective status from due dates, and friendly due text. */

import type { ChecklistItem, Status } from "./types.ts";

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export function effectiveStatus(item: Pick<ChecklistItem, "status" | "due">, now = new Date()): Status {
  if (item.status === "DONE") return "DONE";
  if (item.due) {
    const due = new Date(item.due);
    if (due.getTime() < now.getTime()) return "OVERDUE";
    if (sameDay(due, now)) return "DUE_TODAY";
  }
  return item.status;
}

export function dueText(iso: string | undefined, now = new Date()): string {
  if (!iso) return "No due date";
  const due = new Date(iso);
  const ms = due.getTime() - now.getTime();
  const hours = Math.round(Math.abs(ms) / 36e5);
  const days = Math.round(Math.abs(ms) / 864e5);
  const time = due.toLocaleTimeString("en-CA", { hour: "numeric", minute: "2-digit" });
  if (ms < 0) {
    if (hours < 24) return `${hours <= 1 ? "1 hour" : `${hours} hours`} overdue`;
    return `${days} ${days === 1 ? "day" : "days"} overdue`;
  }
  if (sameDay(due, now)) return `Due today, ${time}`;
  if (hours < 48) return `Due in ${hours} hours`;
  return `Due ${due.toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric" })}`;
}

export function countdown(iso: string, now = new Date()): string {
  const ms = new Date(iso).getTime() - now.getTime();
  if (ms <= 0) return "Deadline passed";
  const h = Math.floor(ms / 36e5);
  if (h < 48) return `${h} ${h === 1 ? "hour" : "hours"} left`;
  return `${Math.floor(h / 24)} days left`;
}

export const money = (n: number) => n.toLocaleString("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });
export const shortDate = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-CA", { month: "short", day: "numeric", year: "numeric" }) : "—");
