/** Desktop pieces for the office and broker screens: side nav, page header, money lines, confidence. */

import type { ReactNode } from "react";
import { Link } from "../../app/router.tsx";
import { Icon, type IconName } from "./icons.tsx";
import { focusRing } from "./controls.tsx";

export interface SideNavItem { href: string; label: string; icon: IconName; active: boolean; badge?: number }

/** Navy side nav. On narrow screens it becomes a scrolling row under the header. */
export function SideNav({ items, footer }: { items: SideNavItem[]; footer?: ReactNode }) {
  return (
    <nav aria-label="Main" className="bg-[rgb(16_37_66)] text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col">
      <ul className="flex gap-1 overflow-x-auto p-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:p-3">
        {items.map((it) => (
          <li key={it.href} className="shrink-0">
            <Link
              href={it.href} aria-current={it.active ? "page" : undefined}
              className={`relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-base font-medium ${focusRing} ${it.active ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
            >
              {it.active && <span aria-hidden className="absolute inset-y-2 left-0 w-1 rounded-full bg-brand" />}
              <Icon name={it.icon} size={20} />
              <span className="flex-1">{it.label}</span>
              {!!it.badge && <span className="rounded-full bg-white px-2 text-sm font-bold text-[rgb(16_37_66)]">{it.badge}</span>}
            </Link>
          </li>
        ))}
      </ul>
      {footer && <div className="mt-auto hidden p-4 lg:block">{footer}</div>}
    </nav>
  );
}

export function PageHeader({ title, sub, actions, back }: { title: string; sub?: ReactNode; actions?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <header className="mb-6">
      {back && (
        <Link href={back.href} className="-ml-2 mb-1 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-base font-medium text-navy">
          <Icon name="chevronLeft" size={20} />{back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy">{title}</h1>
          {sub && <p className="mt-1 text-lg text-ink-2">{sub}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export const cad = (n: number) => n.toLocaleString("en-CA", { style: "currency", currency: "CAD" });

/** Money worked out line by line: label, how it's worked out, amount. Totals are ruled off. */
export function MoneyLines({ lines, caption }: { lines: { label: string; how?: string; amount: number; kind?: "total" | "less" }[]; caption?: string }) {
  return (
    <table className="w-full text-base">
      {caption && <caption className="sr-only">{caption}</caption>}
      <tbody>
        {lines.map((l) => (
          <tr key={l.label} className={l.kind === "total" ? "border-t-2 border-navy/70" : "border-t border-line first:border-t-0"}>
            <th scope="row" className="py-3 pr-4 text-left align-top font-normal">
              <span className={l.kind === "total" ? "font-semibold text-navy" : "text-ink"}>{l.label}</span>
              {l.how && <span className="block text-sm text-ink-2">{l.how}</span>}
            </th>
            <td className={`py-3 text-right align-top tabular-nums ${l.kind === "total" ? "font-semibold text-navy" : "text-ink"}`}>
              {l.amount < 0 ? `− ${cad(-l.amount)}` : cad(l.amount)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** How sure a suggestion is: a word, a bar and the percentage. */
export function Confidence({ value }: { value: number }) {
  const [word, cls] = value >= 90 ? ["High", "bg-st-done text-st-done"] : value >= 70 ? ["Medium", "bg-st-today text-st-today"] : ["Low", "bg-st-unsure text-st-unsure"];
  const [bar, text] = cls.split(" ");
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm">
      <span aria-hidden className="h-2 w-14 overflow-hidden rounded-full bg-sunken"><span className={`block h-full ${bar}`} style={{ width: `${value}%` }} /></span>
      <span className={`font-semibold ${text}`}>{word}</span>
      <span className="text-ink-2">{value}%</span>
    </span>
  );
}

/** A simple data table with a header row. */
export function DataTable({ head, children, caption }: { head: ReactNode[]; children: ReactNode; caption: string }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-card">
      <table className="w-full text-left text-base">
        <caption className="sr-only">{caption}</caption>
        <thead className="border-b border-line bg-sunken text-sm font-semibold text-ink-2">
          <tr>{head.map((h, i) => <th key={i} scope="col" className="px-4 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function Td({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <td className={`px-4 py-3 align-middle ${className}`}>{children}</td>;
}
