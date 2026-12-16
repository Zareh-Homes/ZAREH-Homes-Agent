/** Layout pieces: cards, sections, banners, tabs, progress, states, brand, bottom tab bar. */

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "../../app/router.tsx";
import { Icon, type IconName } from "./icons.tsx";
import { Button, focusRing } from "./controls.tsx";
import type { BrokerageSettings } from "../../lib/data/types.ts";

export function Card({ children, className = "", as: As = "div" }: { children: ReactNode; className?: string; as?: "div" | "li" | "section" }) {
  return <As className={`rounded-2xl border border-line bg-card ${className}`}>{children}</As>;
}

export function Section({ title, count, action, children }: { title: string; count?: number; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-navy">
          {title}
          {count !== undefined && <span className="ml-2 text-base font-medium text-ink-2">{count}</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Banner({ tone, title, children, action, icon }: { tone: "critical" | "info" | "warning"; title: string; children?: ReactNode; action?: ReactNode; icon?: IconName }) {
  const cls = {
    critical: "border-st-overdue/40 bg-st-overdue-bg text-st-overdue",
    warning: "border-st-today/40 bg-st-today-bg text-st-today",
    info: "border-st-review/30 bg-st-review-bg text-st-review",
  }[tone];
  return (
    <div role={tone === "critical" ? "alert" : "status"} className={`rounded-2xl border p-4 ${cls}`}>
      <div className="flex gap-3">
        <Icon name={icon ?? (tone === "info" ? "help" : "alert")} size={22} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold">{title}</p>
          {children && <div className="mt-1 text-base text-ink">{children}</div>}
          {action && <div className="mt-3">{action}</div>}
        </div>
      </div>
    </div>
  );
}

// ── States ───────────────────────────────────────────────────────────────────

export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <span className="sr-only">{label}</span>
      {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-sunken motion-reduce:animate-none" />)}
    </div>
  );
}

export function EmptyState({ icon = "checkCircle", title, children, action }: { icon?: IconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line bg-card px-6 py-10 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-sunken text-navy"><Icon name={icon} size={28} /></span>
      <p className="mt-4 text-lg font-semibold text-navy">{title}</p>
      {children && <p className="mt-1 text-base text-ink-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl border border-st-overdue/30 bg-st-overdue-bg px-6 py-10 text-center">
      <Icon name="alert" size={28} className="text-st-overdue" />
      <p className="mt-3 text-lg font-semibold text-st-overdue">Something went wrong</p>
      <p className="mt-1 text-base text-ink">{message}. Your work is safe.</p>
      {onRetry && <div className="mt-5"><Button onClick={onRetry}>Try again</Button></div>}
    </div>
  );
}

// ── Navigation ───────────────────────────────────────────────────────────────

/** Scrollable tabs: the active tab scrolls into view and a fade shows there's more. */
export function Tabs({ tabs, current, label }: { tabs: { key: string; label: string; href: string; badge?: number }[]; current: string; label: string }) {
  const row = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = row.current;
    if (!el) return;
    const active = el.querySelector<HTMLElement>("[aria-current=page]");
    // Scroll the row only (scrollIntoView would also scroll the page)
    if (active) el.scrollLeft = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
    const check = () => setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
    check();
    el.addEventListener("scroll", check, { passive: true });
    return () => el.removeEventListener("scroll", check);
  }, [current]);
  return (
    <nav aria-label={label} className="relative -mx-4 border-b border-line">
      <div ref={row} className="flex gap-1 overflow-x-auto px-4 [scrollbar-width:none]">
        {tabs.map((t) => {
          const on = t.key === current;
          return (
            <Link
              key={t.key} href={t.href} aria-current={on ? "page" : undefined}
              className={`relative inline-flex min-h-12 shrink-0 items-center gap-1.5 px-3 text-base font-medium ${focusRing} ${on ? "text-navy" : "text-ink-2 hover:text-navy"}`}
            >
              {t.label}
              {!!t.badge && <span className="rounded-full bg-st-overdue px-1.5 text-sm font-semibold text-white">{t.badge}</span>}
              {on && <span aria-hidden className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-brand" />}
            </Link>
          );
        })}
      </div>
      {more && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-page to-transparent" />}
    </nav>
  );
}

export function ProgressBar({ step, of, label }: { step: number; of: number; label: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm font-medium text-ink-2"><span>{label}</span><span>Step {step} of {of}</span></div>
      <div role="progressbar" aria-valuemin={1} aria-valuemax={of} aria-valuenow={step} aria-label={label} className="mt-2 h-2 overflow-hidden rounded-full bg-sunken">
        <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${(step / of) * 100}%` }} />
      </div>
    </div>
  );
}

export interface TabBarItem { href: string; label: string; icon: IconName; active: boolean; badge?: number; primary?: boolean }

/** Phone bottom navigation. The "primary" item is the raised + button. */
export function BottomTabBar({ items }: { items: TabBarItem[] }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <ul className="mx-auto flex max-w-xl">
        {items.map((it) => (
          <li key={it.href} className="flex-1">
            <Link
              href={it.href} aria-current={it.active ? "page" : undefined} aria-label={it.primary ? it.label : undefined}
              className={`relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-medium ${focusRing} ${it.active ? "text-navy" : "text-ink-2"}`}
            >
              {it.primary ? (
                <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-on shadow-md"><Icon name={it.icon} size={26} /></span>
              ) : (
                <>
                  {it.active && <span aria-hidden className="absolute top-0 h-[3px] w-10 rounded-full bg-brand" />}
                  <Icon name={it.icon} size={24} />
                  <span>{it.label}</span>
                  {!!it.badge && (
                    <span className="absolute left-1/2 top-1.5 ml-2 min-w-6 rounded-full bg-st-overdue px-1.5 text-center text-sm font-bold leading-6 text-white">
                      {it.badge}<span className="sr-only"> need you</span>
                    </span>
                  )}
                </>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// ── Brand ────────────────────────────────────────────────────────────────────

/**
 * The brokerage logo from settings. Shows the brokerage name in text until
 * (and unless) the image actually loads, so a missing file never shows a
 * broken image. The logo itself is never drawn here.
 */
export function BrandLogo({ brokerage, variant = "full", className = "" }: { brokerage: BrokerageSettings; variant?: "full" | "mark"; className?: string }) {
  const src = variant === "full" ? brokerage.logoFull : brokerage.logoMark;
  const [ok, setOk] = useState(false);
  useEffect(() => {
    setOk(false);
    const img = new Image();
    img.onload = () => setOk(img.naturalWidth > 0);
    img.src = src;
  }, [src]);
  if (ok) return <img src={src} alt={brokerage.name} className={`${variant === "full" ? "h-9 w-auto" : "size-9"} ${className}`} />;
  return (
    <span className={`block leading-tight ${className}`}>
      <span className="block text-base font-bold tracking-wide text-navy">{variant === "full" ? brokerage.name : brokerage.shortName}</span>
    </span>
  );
}

/** Brokerage accent as the --brand CSS variable, for a subtree. */
export function brandStyle(hex: string): CSSProperties {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) return {};
  return { ["--brand" as string]: `${parseInt(m[1]!, 16)} ${parseInt(m[2]!, 16)} ${parseInt(m[3]!, 16)}` };
}
