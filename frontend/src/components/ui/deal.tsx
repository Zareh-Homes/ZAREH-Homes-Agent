/** Deal-shaped building blocks, reused by the agent, office and broker screens. */

import type { ReactNode } from "react";
import { Link } from "../../app/router.tsx";
import { Icon, type IconName } from "./icons.tsx";
import { StatusDot, StatusPill, StatusWord } from "./status.tsx";
import { focusRing } from "./controls.tsx";
import type { Status } from "../../lib/data/types.ts";

// ── Stage bar ────────────────────────────────────────────────────────────────

export function StageBar({ stages, current, stopped }: { stages: string[]; current: number; stopped?: string }) {
  return (
    <div>
      <ol className="flex gap-1" aria-label="Deal stage">
        {stages.map((s, i) => {
          const state = stopped ? "stopped" : i < current ? "done" : i === current ? "current" : "todo";
          return (
            <li key={s} className={`min-w-0 ${state === "current" ? "flex-[1.7]" : "flex-1"}`} aria-current={state === "current" ? "step" : undefined}>
              <span aria-hidden className={`block h-2 rounded-full ${state === "done" ? "bg-st-done" : state === "current" ? "bg-primary" : state === "stopped" ? "bg-st-waiting/40" : "bg-sunken"}`} />
              <span className={`mt-1.5 block truncate text-sm ${state === "current" ? "font-semibold text-navy" : "text-ink-2"}`}>
                {state === "done" && <span className="sr-only">Done: </span>}
                {state === "current" && <span className="sr-only">Now: </span>}
                {s}
              </span>
            </li>
          );
        })}
      </ol>
      {stopped && <p className="mt-2 flex items-center gap-1.5 text-base font-medium text-st-waiting"><Icon name="stop" size={18} />{stopped}</p>}
    </div>
  );
}

// ── Rows and cards ───────────────────────────────────────────────────────────

/** One to-do: status, title, who/when, one action. */
export function ChecklistRow({
  status, title, meta, note, action,
}: { status: Status; title: string; meta?: ReactNode; note?: string; action?: ReactNode }) {
  return (
    <div className="flex gap-3 p-4">
      <StatusDot status={status} />
      <div className="min-w-0 flex-1">
        <p className={`text-base font-medium ${status === "DONE" ? "text-ink-2" : "text-navy"}`}>{title}</p>
        <p className="mt-0.5 text-sm text-ink-2"><StatusWord status={status} />{meta && <> · {meta}</>}</p>
        {note && <p className="mt-1 text-sm text-ink">{note}</p>}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

export function DealCard({
  href, address, city, tags, status, statusLabel, next, closing,
}: { href: string; address: string; city: string; tags: string[]; status?: Status; statusLabel?: string; next?: string; closing?: string }) {
  return (
    <Link href={href} className={`block rounded-2xl border border-line bg-card p-4 hover:bg-sunken ${focusRing}`}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-semibold text-navy">{address}</p>
          <p className="text-base text-ink-2">{city}</p>
        </div>
        <Icon name="chevronRight" size={22} className="mt-1 text-ink-3" />
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {tags.map((t) => <span key={t} className="rounded-md bg-sunken px-2 py-0.5 text-sm font-medium text-ink-2">{t}</span>)}
      </div>
      {(status || closing) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          {status ? <StatusPill status={status} label={statusLabel} /> : <span />}
          {closing && <span className="text-sm text-ink-2">{closing}</span>}
        </div>
      )}
      {next && <p className="mt-2 text-base text-ink">{next}</p>}
    </Link>
  );
}

export function PersonCard({
  name, role, company, phone, email, missing, action,
}: { name: string; role: string; company?: string; phone?: string; email?: string; missing?: boolean; action?: ReactNode }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <div className={`rounded-2xl border bg-card p-4 ${missing ? "border-st-overdue/40" : "border-line"}`}>
      <div className="flex items-start gap-3">
        <span aria-hidden className={`flex size-11 shrink-0 items-center justify-center rounded-full text-base font-semibold ${missing ? "bg-st-overdue-bg text-st-overdue" : "bg-sunken text-navy"}`}>
          {missing ? <Icon name="alert" size={20} /> : initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-ink-2">{role}</p>
          <p className="text-base font-semibold text-navy">{missing ? "Not added yet" : name}</p>
          {company && <p className="text-base text-ink-2">{company}</p>}
        </div>
        {missing && <StatusPill status="OVERDUE" label="Missing" />}
      </div>
      {(phone || email) && (
        <div className="mt-3 flex gap-2">
          {phone && <a href={`tel:${phone}`} className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line text-base font-medium text-navy ${focusRing}`}><Icon name="phone" size={18} />Call</a>}
          {email && <a href={`mailto:${email}`} className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-line text-base font-medium text-navy ${focusRing}`}><Icon name="mail" size={18} />Email</a>}
        </div>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function MoneyCard({ label, amount, sub, status, statusLabel }: { label: string; amount: string; sub?: string; status: Status; statusLabel?: string }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
      <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sunken text-navy"><Icon name="dollar" size={20} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-base text-ink-2">{label}</p>
        <p className="text-xl font-semibold tabular-nums text-navy">{amount}</p>
        {sub && <p className="text-sm text-ink-2">{sub}</p>}
      </div>
      <StatusPill status={status} label={statusLabel} />
    </div>
  );
}

export function ConditionCard({
  label, forWhom, deadline, countdown, status, statusLabel, action,
}: { label: string; forWhom: string; deadline: string; countdown?: string; status: Status; statusLabel?: string; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold text-navy">{label}</p>
          <p className="text-base text-ink-2">For the {forWhom.toLowerCase()} · deadline {deadline}</p>
        </div>
        <StatusPill status={status} label={statusLabel} />
      </div>
      {countdown && (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-sunken px-3 py-2.5 text-base font-semibold tabular-nums text-navy">
          <Icon name="clock" size={18} />{countdown}
        </p>
      )}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** A document with a page-thumbnail placeholder (real thumbnails come with the file viewer). */
export function DocumentRow({ name, pages, status, flags, meta, action }: { name: string; pages: number; status: Status; flags: string[]; meta?: string; action?: ReactNode }) {
  return (
    <div className="flex gap-3 p-4">
      <div aria-hidden className={`relative flex h-16 w-12 shrink-0 flex-col justify-center gap-1 rounded-md border px-2 ${pages ? "border-line bg-card" : "border-dashed border-line bg-sunken"}`}>
        {pages ? [70, 90, 60, 85].map((w, i) => <span key={i} className="block h-1 rounded bg-line" style={{ width: `${w}%` }} />) : <Icon name="file" size={20} className="mx-auto text-ink-3" />}
        {pages > 0 && <span className="absolute -bottom-2 -right-2 rounded-md bg-primary px-1 text-sm font-semibold text-primary-on">{pages}p</span>}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-base font-medium text-navy">{name}</p>
        {meta && <p className="text-sm text-ink-2">{meta}</p>}
        <div className="mt-2"><StatusPill status={status} /></div>
        {flags.map((f) => <p key={f} className="mt-2 flex items-start gap-1.5 text-base text-ink"><Icon name="alert" size={18} className="mt-0.5 text-st-fix" />{f}</p>)}
        {action && <div className="mt-3">{action}</div>}
      </div>
    </div>
  );
}

export function TimelineRow({ icon = "activity", who, text, when }: { icon?: IconName; who: string; text: string; when: string }) {
  return (
    <li className="flex gap-3 p-4">
      <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sunken text-ink-2"><Icon name={icon} size={18} /></span>
      <div>
        <p className="text-base text-navy">{text}</p>
        <p className="text-sm text-ink-2">{who} · {when}</p>
      </div>
    </li>
  );
}

export function StatTile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <p className="text-sm font-medium text-ink-2">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-navy">{value}</p>
      {sub && <p className="text-sm text-ink-2">{sub}</p>}
    </div>
  );
}
