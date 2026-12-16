/** Demo-only role switcher (top right): Agent / Office admin / Broker. */

import { navigate } from "../app/router.tsx";
import { focusRing } from "../components/ui/index.ts";

const ROLES = [
  { key: "agent", label: "Agent", href: "/ui/agent" },
  { key: "office", label: "Office admin", href: "/ui/office" },
  { key: "broker", label: "Broker (next)", href: "" },
] as const;

export function RoleSwitcher({ current }: { current: "agent" | "office" | "broker" }) {
  return (
    <>
      <label className="sr-only" htmlFor="role">View as (demo)</label>
      <select
        id="role" value={current}
        onChange={(e) => { const r = ROLES.find((x) => x.key === e.target.value); if (r?.href) navigate(r.href); }}
        className={`min-h-11 rounded-xl border border-line bg-card px-3 text-base font-medium text-navy ${focusRing}`}
      >
        {ROLES.map((r) => <option key={r.key} value={r.key} disabled={!r.href}>{r.label}</option>)}
      </select>
    </>
  );
}
