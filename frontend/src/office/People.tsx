/** Agents, the office inbox (emails matched to deals, drafted replies) and settings. */

import { useEffect, useState } from "react";
import { Link, navigate } from "../app/router.tsx";
import { useOfficeData, type OfficeEmail } from "../lib/data/office.ts";
import { shortDate } from "../lib/data/status.ts";
import type { Status } from "../lib/data/types.ts";
import {
  Banner, BrandLogo, Button, Card, Confidence, ConfirmDialog, DataTable, EmptyState, ErrorState, Icon, Input, LoadingState, PageHeader, Section, StatusPill, Tabs, Td, Textarea, cad, focusRing, useToast,
} from "../components/ui/index.ts";

function expiry(iso: string): { status: Status; label: string } {
  const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 864e5);
  if (days < 0) return { status: "OVERDUE", label: "Expired" };
  if (days <= 30) return { status: "DUE_TODAY", label: `Expires in ${days} days` };
  return { status: "DONE", label: `Current to ${shortDate(iso)}` };
}

export function AgentsScreen() {
  const agents = useOfficeData((s) => s.agents(), "agents");
  const toast = useToast();
  if (agents.status === "loading") return <LoadingState label="Loading agents" />;
  if (agents.status === "error") return <ErrorState message={agents.error} onRetry={agents.reload} />;
  return (
    <div>
      <PageHeader title="Agents" sub={`${agents.data.length} agents`} actions={<Button variant="primary" icon="plus" onClick={() => toast("Sample only: invitations come with sign-up (Prompt 14).")}>Invite agent</Button>} />
      {agents.data.length === 0 ? <EmptyState icon="users" title="No agents yet" /> : (
        <DataTable caption="Agents" head={["Agent", "Onboarding", "Open deals", "Balance owing", "RECO registration", "E&O insurance"]}>
          {agents.data.map((a) => {
            const reco = expiry(a.recoExpiry);
            const eo = expiry(a.insuranceExpiry);
            return (
              <tr key={a.id}>
                <Td><p className="font-semibold text-navy">{a.name}</p><p className="text-sm text-ink-2">{a.status === "ACTIVE" ? "Active" : "Onboarding"}</p></Td>
                <Td>
                  {a.onboardingDone === a.onboardingTotal ? <StatusPill status="DONE" label="Complete" /> : (
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden className="h-2 w-20 overflow-hidden rounded-full bg-sunken"><span className="block h-full bg-primary" style={{ width: `${(a.onboardingDone / a.onboardingTotal) * 100}%` }} /></span>
                      <span className="text-base text-navy">{a.onboardingDone} of {a.onboardingTotal}</span>
                    </span>
                  )}
                </Td>
                <Td className="tabular-nums">{a.openDeals}</Td>
                <Td className="tabular-nums">{a.owing ? <span className="font-semibold text-st-overdue">{cad(a.owing)}</span> : <span className="text-ink-2">Nothing</span>}</Td>
                <Td><StatusPill status={reco.status} label={reco.label} /></Td>
                <Td><StatusPill status={eo.status} label={eo.label} /></Td>
              </tr>
            );
          })}
        </DataTable>
      )}
    </div>
  );
}

export function OfficeInbox({ id }: { id?: string }) {
  const emails = useOfficeData((s) => s.emails(), "emails");
  const toast = useToast();
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState(false);
  const list = emails.status === "ready" ? emails.data : [];
  const email: OfficeEmail | undefined = list.find((e) => e.id === id) ?? list[0];
  useEffect(() => setDraft(email?.draft ?? ""), [email?.id]);
  if (emails.status === "loading") return <LoadingState label="Loading emails" />;
  if (emails.status === "error") return <ErrorState message={emails.error} onRetry={emails.reload} />;

  return (
    <div>
      <PageHeader title="Office inbox" sub="Emails matched to deals, with a drafted reply for you to approve." />
      {!email ? <EmptyState icon="inbox" title="Inbox is empty" /> : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <Card className="divide-y divide-line self-start overflow-hidden">
            {list.map((e) => (
              <button key={e.id} type="button" onClick={() => navigate(`/ui/office/inbox?id=${e.id}`, { replace: true })} aria-current={e.id === email.id || undefined}
                className={`block w-full p-4 text-left ${focusRing} ${e.id === email.id ? "bg-sunken" : "hover:bg-sunken"}`}>
                <span className="flex items-center justify-between gap-2">
                  <span className={`truncate text-base ${e.unread ? "font-bold" : "font-medium"} text-navy`}>{e.unread && <span className="mr-2 inline-block size-2.5 rounded-full bg-brand align-middle"><span className="sr-only">Unread</span></span>}{e.from}</span>
                  <span className="shrink-0 text-sm text-ink-2">{shortDate(e.receivedAt)}</span>
                </span>
                <span className="block truncate text-base text-ink">{e.subject}</span>
                <span className="mt-1 block text-sm text-ink-2">{e.match ? <><Icon name="home" size={14} className="mr-1 inline" />{e.match.address}</> : "Not matched to a deal"}</span>
              </button>
            ))}
          </Card>
          <div className="space-y-4">
            <Card className="p-6">
              <p className="text-sm text-ink-2">{email.fromRole}</p>
              <h2 className="text-xl font-semibold text-navy">{email.subject}</h2>
              <p className="text-base text-ink-2">From {email.from} · {shortDate(email.receivedAt)}</p>
              <p className="mt-4 whitespace-pre-line text-base text-ink">{email.body}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-sunken p-3">
                {email.match ? (
                  <>
                    <span className="text-base text-navy">Matched to <Link href={`/ui/office/review/${email.match.dealId}`} className="inline-flex min-h-11 items-center font-semibold underline">{email.match.address}</Link></span>
                    <Confidence value={email.match.confidence} />
                  </>
                ) : <span className="text-base text-ink-2">Not matched to a deal. Nothing to draft.</span>}
              </div>
            </Card>
            {email.draft && (
              <Card className="space-y-3 p-6">
                <Textarea label="Drafted reply" value={draft} onChange={(e) => setDraft(e.target.value)} rows={8} hint="Check it, edit it, then approve. Nothing goes out without your OK." />
                <div className="flex flex-wrap justify-end gap-2">
                  <Button onClick={() => toast("Draft discarded. Sample only.")}>Discard</Button>
                  <Button variant="primary" icon="send" onClick={() => setConfirm(true)}>Approve and send</Button>
                </div>
              </Card>
            )}
          </div>
        </div>
      )}
      <ConfirmDialog open={confirm} title="Send this reply?" confirmLabel="Send" onCancel={() => setConfirm(false)}
        onConfirm={() => { setConfirm(false); toast("Not sent: this is sample data."); }}>
        To {email?.from}. This prototype doesn't send anything.
      </ConfirmDialog>
    </div>
  );
}

const SETTING_TABS = [["profile", "Brokerage profile"], ["fees", "Fee schedule"], ["checklists", "Checklist templates"], ["reminders", "Reminders"], ["skyslope", "SkySlope"], ["akbar", "Ask Akbar sources"]] as const;

export function SettingsScreen({ tab: raw }: { tab: string }) {
  const tab = SETTING_TABS.find(([k]) => k === raw)?.[0] ?? "profile";
  const settings = useOfficeData((s) => s.settings(), "settings");
  const toast = useToast();
  const [template, setTemplate] = useState(0);
  const save = () => toast("Sample only: settings aren't saved in the prototype.");
  return (
    <div>
      <PageHeader title="Settings" />
      <Tabs label="Settings" current={tab} tabs={SETTING_TABS.map(([k, l]) => ({ key: k, label: l, href: `/ui/office/settings?tab=${k}` }))} />
      <div className="mt-6">
        {settings.status === "loading" && <LoadingState label="Loading settings" />}
        {settings.status === "error" && <ErrorState message={settings.error} onRetry={settings.reload} />}
        {settings.status === "ready" && (() => {
          const s = settings.data;
          const b = s.brokerage;
          if (tab === "profile") return (
            <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
              <Card className="grid gap-4 p-6 sm:grid-cols-2">
                <Input label="Brokerage name" defaultValue={b.name} />
                <Input label="Legal name" defaultValue={b.legalName} />
                <Input label="Address" defaultValue={b.address} />
                <Input label="Broker of record" defaultValue={b.brokerOfRecord} />
                <Input label="HST number" defaultValue={b.hstNumber} />
                <Input label="RECO registration" defaultValue={b.recoRegistration} />
                <Input label="Accent colour" defaultValue={b.accent} />
                <div className="flex items-end"><Button variant="primary" block onClick={save}>Save</Button></div>
              </Card>
              <Card className="space-y-4 p-6">
                <h2 className="text-lg font-semibold text-navy">Logos</h2>
                {([["Full logo", "full", b.logoFull], ["Mark only", "mark", b.logoMark]] as const).map(([label, v, path]) => (
                  <div key={v}>
                    <p className="text-base font-medium text-navy">{label}</p>
                    <div className="mt-2 flex min-h-16 items-center rounded-xl border border-dashed border-line bg-white p-3"><BrandLogo brokerage={b} variant={v} /></div>
                    <p className="mt-1 break-all font-mono text-sm text-ink-2">{path}</p>
                  </div>
                ))}
                <p className="text-sm text-ink-2">Until the files exist, the brokerage name shows in text.</p>
              </Card>
            </div>
          );
          if (tab === "fees") return (
            <DataTable caption="Fee schedule" head={["Fee", "Amount", "When"]}>
              {s.fees.map((f) => <tr key={f.label}><Td className="font-semibold text-navy">{f.label}</Td><Td className="tabular-nums">{f.amount}</Td><Td>{f.when}</Td></tr>)}
            </DataTable>
          );
          if (tab === "checklists") {
            const t = s.templates[template]!;
            return (
              <div className="grid gap-6 lg:grid-cols-[1fr_2fr]">
                <Card className="divide-y divide-line self-start overflow-hidden">
                  {s.templates.map((x, i) => (
                    <button key={x.key} type="button" onClick={() => setTemplate(i)} aria-current={i === template || undefined}
                      className={`flex min-h-12 w-full items-center justify-between px-4 text-left text-base font-medium text-navy ${focusRing} ${i === template ? "bg-sunken" : "hover:bg-sunken"}`}>
                      {x.label}<Icon name="chevronRight" size={18} className="text-ink-3" />
                    </button>
                  ))}
                </Card>
                <Section title={t.label} count={t.items.length} action={<Button icon="plus" onClick={save}>Add item</Button>}>
                  <DataTable caption={t.label} head={["Item", "Who", "When"]}>
                    {t.items.map((it) => <tr key={it.title}><Td className="text-navy">{it.title}</Td><Td>{it.owner}</Td><Td>{it.when}</Td></tr>)}
                  </DataTable>
                </Section>
              </div>
            );
          }
          if (tab === "reminders") return (
            <DataTable caption="Reminder timings" head={["Reminder", "When it's sent (in the app, to staff and agents only)"]}>
              {s.reminders.map((r) => <tr key={r.label}><Td className="font-semibold text-navy">{r.label}</Td><Td>{r.timing}</Td></tr>)}
            </DataTable>
          );
          if (tab === "skyslope") return (
            <Card className="max-w-2xl space-y-4 p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-navy">SkySlope connection</h2>
                <StatusPill status="WAITING" label={s.skyslope.connected ? "Connected" : "Not connected"} />
              </div>
              <p className="text-base text-ink">Connecting needs SkySlope API keys. Sync health shows here once connected (Prompt 13).</p>
              <Button disabled>Connect SkySlope</Button>
            </Card>
          );
          return (
            <div className="max-w-2xl space-y-4">
              <Banner tone="info" title="Ask Akbar comes in Prompt 15">These are the sources it will answer from.</Banner>
              <DataTable caption="Ask Akbar sources" head={["Source", "Status"]}>
                {s.akbarSources.map((x) => <tr key={x.name}><Td className="text-navy">{x.name}</Td><Td><StatusPill status={x.status} label={x.statusLabel} /></Td></tr>)}
              </DataTable>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
