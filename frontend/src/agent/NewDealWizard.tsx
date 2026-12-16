/**
 * Start a deal: Sale or Lease → my side → (both sides: just me, or with a
 * second agent here) → property & price → parties → review. One question per
 * screen. Shows the multiple-representation consent in plain words.
 */

import { useState } from "react";
import { navigate } from "../app/router.tsx";
import { useData, useSource, type DealType, type NewDealInput, type Side } from "../lib/data/index.ts";
import { money } from "../lib/data/status.ts";
import {
  Banner, Button, Card, ChoiceCard, DateInput, ErrorState, Icon, Input, LoadingState, MoneyInput, ProgressBar, Select, useToast,
} from "../components/ui/index.ts";
import { BASE, SIDE_LABEL, TYPE_LABEL } from "./labels.ts";

type StepKey = "type" | "side" | "who" | "property" | "parties" | "review";

interface Draft {
  type?: DealType;
  side?: Side;
  who?: "me" | "two";
  coAgentId?: string;
  address: string;
  unit: string;
  city: string;
  price: string;
  closingDate: string;
  client1: string;
  client2: string;
  otherAgent: string;
  otherBrokerage: string;
}

const EMPTY: Draft = { address: "", unit: "", city: "", price: "", closingDate: "", client1: "", client2: "", otherAgent: "", otherBrokerage: "" };
const PRESETS: Record<string, Partial<Draft>> = {
  both: { type: "SALE", side: "BOTH" },
  "both-two": { type: "SALE", side: "BOTH", who: "two", coAgentId: "a2" },
  filled: { type: "SALE", side: "BUYER", address: "15 Thornbury Way", city: "Hamilton", price: "715000", closingDate: "2027-02-26", client1: "Rowan Pike", otherAgent: "Dana Ruiz", otherBrokerage: "Escarpment Realty" },
};

const sideOptions = (type: DealType, firm: string): { key: Side; title: string; description: string }[] =>
  type === "LEASE"
    ? [
        { key: "LANDLORD", title: "Landlord", description: "I'm renting out the property for the owner" },
        { key: "TENANT", title: "Tenant", description: "I'm helping someone rent" },
        { key: "BOTH", title: "Both sides", description: `Landlord and tenant are both ${firm} clients` },
      ]
    : [
        { key: "SELLER", title: "Seller", description: "I have the listing" },
        { key: "BUYER", title: "Buyer", description: "I'm helping someone buy" },
        { key: "BOTH", title: "Both sides", description: `Seller and buyer are both ${firm} clients` },
      ];

function ConsentNote({ two, firm }: { two: boolean; firm: string }) {
  return (
    <Banner tone="warning" icon="shield" title="Both clients must agree in writing">
      <p>When {firm} acts for both sides, that's called multiple representation. Before anyone signs an offer, both clients need to sign a consent saying they understand and agree.</p>
      {two && <p className="mt-2">This still applies with two {firm} agents. It's the same brokerage on both sides.</p>}
      <p className="mt-2">You'll upload the signed consent in the deal file. The deal can't go firm without it.</p>
    </Banner>
  );
}

export function NewDealWizard({ initialStep, preset }: { initialStep?: string; preset?: string }) {
  const source = useSource();
  const toast = useToast();
  const agents = useData((s) => s.agents(), "agents");
  const brokerage = useData((s) => s.brokerage(), "brokerage");
  const firm = brokerage.status === "ready" ? brokerage.data.shortName : "your brokerage";
  const [d, setD] = useState<Draft>({ ...EMPTY, ...(preset ? PRESETS[preset] : {}) });
  const set = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const [tried, setTried] = useState(false);

  const steps: StepKey[] = ["type", "side", ...(d.side === "BOTH" ? (["who"] as const) : []), "property", "parties", "review"];
  const [step, setStep] = useState<StepKey>(steps.includes(initialStep as StepKey) ? (initialStep as StepKey) : "type");
  const i = steps.indexOf(step);
  const lease = d.type === "LEASE";

  const missing: Record<StepKey, string | null> = {
    type: d.type ? null : "Choose Sale or Lease",
    side: d.side ? null : "Choose your side",
    who: !d.who ? "Choose who's acting" : d.who === "two" && !d.coAgentId ? "Pick the other agent" : null,
    property: !d.address.trim() ? "Add the address" : !d.city.trim() ? "Add the city" : !Number(d.price) ? (lease ? "Add the monthly rent" : "Add the price") : null,
    parties: d.client1.trim() ? null : "Add at least one client",
    review: null,
  };

  const next = () => {
    if (missing[step]) { setTried(true); return; }
    setTried(false);
    setStep(steps[i + 1]!);
  };
  const back = () => (i === 0 ? navigate(BASE) : setStep(steps[i - 1]!));
  const finish = async () => {
    const input: NewDealInput = {
      type: d.type!, side: d.side!, representation: d.side !== "BOTH" ? "SINGLE" : d.who === "two" ? "BOTH_TWO_AGENTS" : "BOTH_ONE_AGENT",
      coAgentId: d.who === "two" ? d.coAgentId : undefined, address: d.address.trim(), unit: d.unit.trim() || undefined, city: d.city.trim(),
      price: Number(d.price), closingDate: d.closingDate || undefined, clientNames: [d.client1, d.client2].map((x) => x.trim()),
      otherSideAgent: d.otherAgent || undefined, otherSideBrokerage: d.otherBrokerage || undefined,
    };
    const { id } = await source.createDeal(input);
    toast("Deal opened. Sample data: saved on this device only.");
    navigate(`${BASE}/deals/${id}`);
  };
  const err = tried ? missing[step] : null;
  const coAgent = agents.status === "ready" ? agents.data.find((a) => a.id === d.coAgentId) : undefined;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <button type="button" onClick={back} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-base font-medium text-navy">
          <Icon name="chevronLeft" size={20} />{i === 0 ? "Cancel" : "Back"}
        </button>
      </div>
      <ProgressBar step={i + 1} of={steps.length} label="Start a deal" />

      {step === "type" && (
        <fieldset className="space-y-3">
          <legend className="mb-3 text-2xl font-bold text-navy">Is this a sale or a lease?</legend>
          <ChoiceCard name="type" icon="home" title="Sale" description="Resale or pre-construction purchase" selected={d.type === "SALE"} onSelect={() => set({ type: "SALE", side: undefined })} />
          <ChoiceCard name="type" icon="key" title="Lease" description="Renting a home" selected={d.type === "LEASE"} onSelect={() => set({ type: "LEASE", side: undefined })} />
        </fieldset>
      )}

      {step === "side" && d.type && (
        <fieldset className="space-y-3">
          <legend className="mb-3 text-2xl font-bold text-navy">Which side are you on?</legend>
          {sideOptions(d.type, firm).map((o) => (
            <ChoiceCard key={o.key} name="side" icon={o.key === "BOTH" ? "users" : "users"} title={o.title} description={o.description} selected={d.side === o.key} onSelect={() => set({ side: o.key, who: undefined, coAgentId: undefined })} />
          ))}
          {d.side === "BOTH" && <ConsentNote two={false} firm={firm} />}
        </fieldset>
      )}

      {step === "who" && (
        <fieldset className="space-y-3">
          <legend className="mb-3 text-2xl font-bold text-navy">Who's acting for each side?</legend>
          <ChoiceCard name="who" title="Just me" description="I represent both clients" selected={d.who === "me"} onSelect={() => set({ who: "me", coAgentId: undefined })} />
          <ChoiceCard name="who" title={`Me and another ${firm} agent`} description="Each client has their own agent here" selected={d.who === "two"} onSelect={() => set({ who: "two" })} />
          {d.who === "two" && (
            agents.status === "loading" ? <LoadingState label="Loading agents" /> : agents.status === "error" ? <ErrorState message={agents.error} onRetry={agents.reload} /> : (
              <Select label="The other agent" value={d.coAgentId ?? ""} onChange={(e) => set({ coAgentId: e.target.value })} error={err === "Pick the other agent" ? err : undefined}>
                <option value="">Choose an agent</option>
                {agents.data.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
              </Select>
            )
          )}
          {d.who && <ConsentNote two={d.who === "two"} firm={firm} />}
        </fieldset>
      )}

      {step === "property" && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-navy">The property</h1>
          <Input label="Street address" autoComplete="off" value={d.address} onChange={(e) => set({ address: e.target.value })} error={err === "Add the address" ? err : undefined} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Unit (if any)" value={d.unit} onChange={(e) => set({ unit: e.target.value })} />
            <Input label="City" value={d.city} onChange={(e) => set({ city: e.target.value })} error={err === "Add the city" ? err : undefined} />
          </div>
          <MoneyInput label={lease ? "Monthly rent" : "Price"} value={d.price} onChange={(e) => set({ price: e.target.value.replace(/[^\d]/g, "") })} error={err?.startsWith("Add the price") || err?.startsWith("Add the monthly") ? err : undefined} hint={Number(d.price) ? money(Number(d.price)) : undefined} />
          <DateInput label={lease ? "Lease starts" : "Closing date"} value={d.closingDate} onChange={(e) => set({ closingDate: e.target.value })} hint="You can change this later" />
        </div>
      )}

      {step === "parties" && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-navy">Who's involved?</h1>
          <Input label={`Your client${d.side === "BOTH" ? " (first side)" : ""}`} value={d.client1} onChange={(e) => set({ client1: e.target.value })} error={err ?? undefined} />
          <Input label={d.side === "BOTH" ? "Client on the other side" : "Second client (optional)"} value={d.client2} onChange={(e) => set({ client2: e.target.value })} />
          {d.side !== "BOTH" && (
            <>
              <Input label="Other side's agent (optional)" value={d.otherAgent} onChange={(e) => set({ otherAgent: e.target.value })} />
              <Input label="Their brokerage (optional)" value={d.otherBrokerage} onChange={(e) => set({ otherBrokerage: e.target.value })} />
            </>
          )}
          <p className="text-base text-ink-2">Lawyers and ID checks come later, from the deal file.</p>
        </div>
      )}

      {step === "review" && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-navy">Check and open the deal</h1>
          <Card className="divide-y divide-line">
            {([
              ["Type", TYPE_LABEL[d.type!], "type"],
              ["My side", SIDE_LABEL[d.side!], "side"],
              ...(d.side === "BOTH" ? [["Acting", d.who === "two" ? `Me and ${coAgent?.name ?? "another agent"}` : "Just me", "who"]] : []),
              ["Property", `${d.address}${d.unit ? `, Unit ${d.unit}` : ""}, ${d.city}`, "property"],
              [lease ? "Rent" : "Price", `${money(Number(d.price))}${lease ? "/month" : ""}`, "property"],
              ["Clients", [d.client1, d.client2].filter(Boolean).join(", "), "parties"],
            ] as [string, string, StepKey][]).map(([k, v, s]) => (
              <div key={k} className="flex items-start gap-3 p-4">
                <div className="min-w-0 flex-1"><p className="text-sm text-ink-2">{k}</p><p className="text-base font-medium text-navy">{v}</p></div>
                <button type="button" onClick={() => setStep(s)} className="min-h-11 rounded-lg px-2 text-base font-medium text-navy underline underline-offset-2">Change</button>
              </div>
            ))}
          </Card>
          {d.side === "BOTH" && <ConsentNote two={d.who === "two"} firm={firm} />}
          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-line p-4 text-base text-ink-2">
            <Icon name="folder" size={22} /> Open in SkySlope: coming soon
          </div>
        </div>
      )}

      {err && step !== "property" && step !== "parties" && step !== "who" && (
        <p role="alert" className="flex items-center gap-2 text-base font-medium text-st-overdue"><Icon name="alert" size={18} />{err}</p>
      )}

      <div className="sticky bottom-20 z-10 -mx-4 bg-page/95 px-4 py-3 backdrop-blur">
        {step === "review"
          ? <Button variant="primary" size="lg" block onClick={finish}>Open the deal</Button>
          : <Button variant="primary" size="lg" block onClick={next}>Next</Button>}
      </div>
    </div>
  );
}
