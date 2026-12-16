/**
 * Mock data for the agent screens. Every name, address, phone and email here
 * is invented. Dates are relative to "now" so the screens always look live.
 * Nothing is saved to a server and nothing is sent to anyone.
 */

import type {
  Agent, AgentDataSource, BrokerageSettings, ChecklistItem, DealFile, DealFilter, DealSummary, NewDealInput, Task, Thread, TodayView,
} from "./index.ts";
import { effectiveStatus } from "./status.ts";

const H = 36e5;
const at = (hours: number) => new Date(Date.now() + hours * H).toISOString();
const day = (days: number, hour = 17) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

export const BROKERAGE: BrokerageSettings = {
  id: "kingsway",
  name: "Kingsway Real Estate Brokerage",
  shortName: "Kingsway",
  accent: "#b3261e",
  logoFull: "/brokerages/kingsway/logo-full.png",
  logoMark: "/brokerages/kingsway/logo-mark.png",
};

const ME: Agent = { id: "a1", name: "Maya Okafor", initials: "MO" };
export const AGENTS: Agent[] = [
  ME,
  { id: "a2", name: "Priya Nair", initials: "PN" },
  { id: "a3", name: "Tom Lindqvist", initials: "TL" },
];

let n = 0;
const item = (stage: ChecklistItem["stage"], title: string, owner: ChecklistItem["owner"], status: ChecklistItem["status"], due?: string, action?: ChecklistItem["action"], note?: string): ChecklistItem =>
  ({ id: `c${++n}`, stage, title, owner, status, due, action, note });

const base = { conditions: [], deposits: [], commission: [], people: [], documents: [], amendments: [], activity: [] };

export const DEALS: DealFile[] = [
  {
    ...base,
    id: "d1", tradeNo: "KW-2026-0142", address: "42 Wexford Lane", city: "Hamilton", type: "SALE", side: "BUYER", representation: "SINGLE",
    stage: "CONDITIONAL", price: 689000, closingDate: day(41), consent: "NOT_NEEDED",
    checklist: [
      item("OFFER", "Signed Agreement of Purchase and Sale", "ME", "DONE"),
      item("OFFER", "Buyer Representation Agreement", "ME", "DONE"),
      item("CONDITIONAL", "Financing condition: waiver or fulfilment", "ME", "WAITING", at(20), { label: "Upload waiver", tab: "conditions" }),
      item("CONDITIONAL", "Deposit receipt from listing brokerage", "ME", "NEEDS_FIX", at(-26), { label: "Fix receipt", tab: "documents" }, "Receipt shows the wrong deposit amount"),
      item("CONDITIONAL", "FINTRAC ID for both buyers", "ME", "UPCOMING", day(3), { label: "Start ID record", tab: "people" }),
      item("FIRM", "Buyer's lawyer details", "ME", "UPCOMING", day(9), { label: "Add lawyer", tab: "people" }),
      item("CLOSING", "Trade record review", "OFFICE", "UPCOMING", day(30)),
    ],
    conditions: [{ id: "k1", label: "Financing", dueAt: at(20), state: "OPEN", forWhom: "Buyer" }, { id: "k2", label: "Home inspection", dueAt: day(-2), state: "WAIVED", forWhom: "Buyer" }],
    deposits: [{ id: "p1", label: "Deposit", amount: 35000, dueAt: day(-3), holder: "Listing brokerage (Bayfront Realty)", state: "RECEIVED" }],
    commission: [{ label: "Co-op commission offered", value: "2.5% + HST" }, { label: "Source", value: "MLS listing" }],
    people: [
      { id: "q1", name: "Jordan Ellis", role: "Buyer", phone: "905-555-0141", email: "jordan.ellis@example.com" },
      { id: "q2", name: "Sam Ellis", role: "Buyer", phone: "905-555-0142" },
      { id: "q3", name: "Rita Moreau", role: "Listing agent", company: "Bayfront Realty Inc.", phone: "905-555-0190" },
      { id: "q4", name: "Seller's lawyer", role: "Seller's lawyer", missing: true },
      { id: "q5", name: "Buyer's lawyer", role: "Buyer's lawyer", missing: true },
    ],
    documents: [
      { id: "f1", name: "Agreement of Purchase and Sale", pages: 7, status: "DONE", flags: [], uploadedAt: day(-4), required: true },
      { id: "f2", name: "Deposit receipt", pages: 1, status: "NEEDS_FIX", flags: ["Amount says $30,000, the APS says $35,000"], uploadedAt: day(-2), required: true },
      { id: "f3", name: "Buyer Representation Agreement", pages: 4, status: "IN_REVIEW", flags: [], uploadedAt: day(-4), required: true },
      { id: "f4", name: "Waiver: financing", pages: 0, status: "WAITING", flags: ["Not uploaded yet"], required: true },
    ],
    amendments: [{ id: "m1", date: day(-2), field: "Inspection deadline", from: day(-3).slice(0, 10), to: day(-2).slice(0, 10), by: "Maya Okafor" }],
    activity: [
      { id: "e1", at: at(-3), who: "Grace Mercer (office)", text: "Sent the deposit receipt back: amount doesn't match the APS" },
      { id: "e2", at: day(-2), who: "Maya Okafor", text: "Recorded the inspection waiver" },
      { id: "e3", at: day(-4), who: "Maya Okafor", text: "Opened the deal" },
    ],
  },
  {
    ...base,
    id: "d2", tradeNo: "KW-2026-0138", address: "118 Orchard Hill Drive", city: "Stoney Creek", type: "SALE", side: "SELLER", representation: "SINGLE",
    stage: "FIRM", price: 924900, closingDate: day(6), consent: "NOT_NEEDED",
    checklist: [
      item("OFFER", "Listing Agreement", "ME", "DONE"),
      item("OFFER", "Signed Agreement of Purchase and Sale", "ME", "DONE"),
      item("FIRM", "Buyer's lawyer details", "ME", "WAITING", day(0, 18), { label: "Ask co-op agent", tab: "people" }, "Needed before the office sends the closing package"),
      item("FIRM", "Waivers: all conditions", "ME", "DONE"),
      item("CLOSING", "Commission statement to seller's lawyer", "OFFICE", "IN_REVIEW", day(2)),
      item("CLOSING", "Key handover arranged", "ME", "UPCOMING", day(5), { label: "Mark arranged", tab: "checklist" }),
    ],
    deposits: [{ id: "p2", label: "Deposit", amount: 50000, dueAt: day(-12), holder: "Kingsway trust account", state: "RECEIVED" }],
    commission: [{ label: "Listing commission", value: "2.5% + HST" }, { label: "Co-op commission", value: "2.5% + HST" }],
    people: [
      { id: "q6", name: "Helen Sato", role: "Seller", phone: "905-555-0163", email: "helen.sato@example.com" },
      { id: "q7", name: "Marcus Bell", role: "Buyer's agent", company: "Northgate Homes Realty", phone: "416-555-0117" },
      { id: "q8", name: "Ines Varga", role: "Seller's lawyer", company: "Varga & Doyle LLP", phone: "905-555-0188" },
      { id: "q9", name: "Buyer's lawyer", role: "Buyer's lawyer", missing: true },
    ],
    documents: [
      { id: "f5", name: "Listing Agreement", pages: 5, status: "DONE", flags: [], uploadedAt: day(-40), required: true },
      { id: "f6", name: "Agreement of Purchase and Sale", pages: 8, status: "DONE", flags: [], uploadedAt: day(-15), required: true },
      { id: "f7", name: "Waiver: financing", pages: 1, status: "DONE", flags: [], uploadedAt: day(-8), required: true },
    ],
    activity: [{ id: "e4", at: day(-8), who: "Maya Okafor", text: "Marked the deal firm" }],
  },
  {
    ...base,
    id: "d3", address: "7 Birchmount Court", city: "Grimsby", type: "SALE", side: "BOTH", representation: "BOTH_ONE_AGENT",
    stage: "CONDITIONAL", price: 1149000, closingDate: day(55), consent: "MISSING",
    checklist: [
      item("OFFER", "Multiple representation consent, signed by both clients", "ME", "OVERDUE", day(-1), { label: "Upload consent", tab: "documents" }),
      item("OFFER", "Signed Agreement of Purchase and Sale", "ME", "DONE"),
      item("CONDITIONAL", "Inspection condition", "ME", "WAITING", day(4), { label: "Open conditions", tab: "conditions" }),
      item("CONDITIONAL", "FINTRAC ID: seller and buyer", "ME", "UNSURE", day(2), { label: "Check ID records", tab: "people" }, "Buyer's ID photo is blurry"),
    ],
    conditions: [{ id: "k3", label: "Home inspection", dueAt: day(4), state: "OPEN", forWhom: "Buyer" }],
    deposits: [{ id: "p3", label: "Deposit", amount: 60000, dueAt: day(1), holder: "Kingsway trust account", state: "EXPECTED" }],
    commission: [{ label: "Total commission", value: "4% + HST" }],
    people: [
      { id: "q10", name: "Owen Fraser", role: "Seller", phone: "905-555-0177" },
      { id: "q11", name: "Lena Park", role: "Buyer", phone: "289-555-0133" },
    ],
    documents: [
      { id: "f8", name: "Multiple representation consent", pages: 0, status: "OVERDUE", flags: ["Required before the deal can go firm"], required: true },
      { id: "f9", name: "Agreement of Purchase and Sale", pages: 7, status: "IN_REVIEW", flags: [], uploadedAt: day(-1), required: true },
    ],
  },
  {
    ...base,
    id: "d4", tradeNo: "KW-2026-0131", address: "1550 Lakeshore Mews", unit: "1204", city: "Oakville", type: "SALE", side: "BOTH", representation: "BOTH_TWO_AGENTS",
    coAgent: AGENTS[1], stage: "FIRM", price: 812000, closingDate: day(24), consent: "SIGNED",
    checklist: [
      item("OFFER", "Multiple representation consent", "ME", "DONE"),
      item("FIRM", "Status certificate review", "ME", "DONE"),
      item("CLOSING", "Split confirmed with Priya Nair", "ME", "UPCOMING", day(6), { label: "Confirm split", tab: "money" }),
    ],
    deposits: [{ id: "p4", label: "Deposit", amount: 40000, dueAt: day(-9), holder: "Kingsway trust account", state: "RECEIVED" }],
    commission: [{ label: "Listing side (Priya Nair)", value: "2% + HST" }, { label: "Buyer side (you)", value: "2% + HST" }],
    people: [
      { id: "q12", name: "Nadia Rahman", role: "Seller", phone: "905-555-0121" },
      { id: "q13", name: "Chris Dalton", role: "Buyer", phone: "647-555-0102" },
      { id: "q14", name: "Priya Nair", role: "Listing agent (Kingsway)", company: "Kingsway" },
      { id: "q15", name: "Abel Osei", role: "Seller's lawyer", company: "Osei Law" },
      { id: "q16", name: "June Whitford", role: "Buyer's lawyer", company: "Whitford Legal" },
    ],
    documents: [{ id: "f10", name: "Multiple representation consent", pages: 2, status: "DONE", flags: [], uploadedAt: day(-20), required: true }],
  },
  {
    ...base,
    id: "d5", tradeNo: "KW-2026-0127", address: "The Larkin Towns, Lot 14", city: "Mississauga", type: "PRE_CON", side: "BUYER", representation: "SINGLE",
    stage: "FIRM", price: 1089990, closingDate: day(540), consent: "NOT_NEEDED",
    checklist: [
      item("FIRM", "10-day cooling-off period ended", "ME", "DONE"),
      item("FIRM", "Second deposit cheque to builder", "CLIENT", "UPCOMING", day(26), { label: "Remind client", tab: "money" }),
    ],
    deposits: [
      { id: "p5", label: "Deposit 1 (on signing)", amount: 20000, dueAt: day(-34), holder: "Builder's lawyer in trust", state: "RECEIVED" },
      { id: "p6", label: "Deposit 2 (30 days)", amount: 34500, dueAt: day(-4), holder: "Builder's lawyer in trust", state: "RECEIVED" },
      { id: "p7", label: "Deposit 3 (60 days)", amount: 54500, dueAt: day(26), holder: "Builder's lawyer in trust", state: "EXPECTED" },
    ],
    commission: [{ label: "Builder commission", value: "Paid in instalments (builder schedule)" }],
    people: [{ id: "q17", name: "Arjun Mehta", role: "Buyer", phone: "416-555-0159" }, { id: "q18", name: "Larkin Developments (sample)", role: "Builder" }],
  },
  {
    ...base,
    id: "d6", tradeNo: "KW-2026-0145", address: "88 Harbourview Lane", unit: "1607", city: "Toronto", type: "LEASE", side: "TENANT", representation: "SINGLE",
    stage: "FIRM", price: 2850, closingDate: day(14), consent: "NOT_NEEDED",
    checklist: [
      item("OFFER", "Agreement to Lease", "ME", "DONE"),
      item("FIRM", "First and last month's rent received", "ME", "DONE"),
      item("CLOSING", "Tenant insurance certificate", "CLIENT", "UPCOMING", day(10), { label: "Remind client", tab: "documents" }),
    ],
    deposits: [
      { id: "p8", label: "First month's rent", amount: 2850, dueAt: day(-5), holder: "Landlord's brokerage", state: "RECEIVED" },
      { id: "p9", label: "Last month's rent", amount: 2850, dueAt: day(-5), holder: "Landlord's brokerage", state: "RECEIVED" },
    ],
    commission: [{ label: "Co-op commission", value: "Half a month's rent + HST" }],
    people: [{ id: "q19", name: "Bea Lindgren", role: "Tenant", phone: "647-555-0186" }, { id: "q20", name: "Kofi Mensah", role: "Landlord's agent", company: "Harbourline Realty" }],
  },
  {
    ...base,
    id: "d7", address: "24 Maple Grove Road", city: "Mississauga", type: "LEASE", side: "LANDLORD", representation: "SINGLE",
    stage: "OFFER", price: 3400, closingDate: day(30), consent: "NOT_NEEDED",
    checklist: [
      item("OFFER", "Ontario Standard Form of Lease", "ME", "WAITING", day(0, 20), { label: "Upload lease", tab: "documents" }, "Tenant's agent is sending the signed copy"),
      item("OFFER", "Listing Agreement (lease)", "ME", "DONE"),
    ],
    people: [{ id: "q21", name: "Gareth Nolan", role: "Landlord", phone: "905-555-0108" }, { id: "q22", name: "Ana Costa", role: "Tenant's agent", company: "Westwind Realty" }],
    documents: [{ id: "f11", name: "Ontario Standard Form of Lease", pages: 0, status: "WAITING", flags: ["Waiting on the tenant's agent"], required: true }],
  },
  {
    ...base,
    id: "d8", tradeNo: "KW-2026-0119", address: "9 Cedarbrook Trail", city: "Hamilton", type: "SALE", side: "SELLER", representation: "SINGLE",
    stage: "FELL_THROUGH", price: 575000, consent: "NOT_NEEDED",
    checklist: [
      item("CONDITIONAL", "Mutual release signed by all parties", "ME", "DONE"),
      item("CONDITIONAL", "Broker signs the mutual release", "OFFICE", "IN_REVIEW", day(1)),
    ],
    deposits: [{ id: "p10", label: "Deposit (to be returned)", amount: 25000, dueAt: day(-30), holder: "Kingsway trust account", state: "RECEIVED" }],
    activity: [{ id: "e5", at: day(-2), who: "Maya Okafor", text: "Marked the deal not proceeding: buyer's financing fell through" }],
  },
];

const THREADS: Thread[] = [
  {
    id: "t1", dealId: "d1", dealAddress: "42 Wexford Lane", subject: "Deposit receipt amount", unread: true,
    messages: [{ id: "x1", from: "Grace Mercer (office)", fromOffice: true, at: at(-3), text: "The deposit receipt says $30,000 but the APS has $35,000. Can you get a corrected receipt from Bayfront?" }],
  },
  {
    id: "t2", dealId: "d2", dealAddress: "118 Orchard Hill Drive", subject: "Buyer's lawyer needed", unread: true,
    messages: [{ id: "x2", from: "Grace Mercer (office)", fromOffice: true, at: at(-20), text: "We need the buyer's lawyer before we send the closing package. Closing is in 6 days." }],
  },
  {
    id: "t3", dealId: "d8", dealAddress: "9 Cedarbrook Trail", subject: "Mutual release", unread: false,
    messages: [
      { id: "x3", from: "Maya Okafor", fromOffice: false, at: day(-2, 10), text: "All parties have signed the mutual release. Uploaded it to the file." },
      { id: "x4", from: "Victor Haddad (broker)", fromOffice: true, at: day(-1, 9), text: "Thanks, I'll sign it today. Deposit goes back once it's signed." },
    ],
  },
];

const summary = (d: DealFile): DealSummary => {
  const open = d.checklist
    .filter((c) => c.owner === "ME" && c.status !== "DONE")
    .map((c) => ({ c, s: effectiveStatus(c) }))
    .sort((a, b) => (a.c.due ?? "9").localeCompare(b.c.due ?? "9"));
  const first = open[0];
  const { checklist, conditions, deposits, commission, people, documents, amendments, activity, ...rest } = d;
  return { ...rest, nextUp: first ? { title: first.c.title, status: first.s, due: first.c.due } : undefined };
};

const tasks = (): Task[] =>
  DEALS.flatMap((d) => d.checklist.filter((c) => c.owner === "ME").map((c) => ({ ...c, dealId: d.id, dealAddress: d.address, effective: effectiveStatus(c) })))
    .sort((a, b) => (a.due ?? "9").localeCompare(b.due ?? "9"));

const ACTIVE = new Set(["OFFER", "CONDITIONAL", "FIRM", "CLOSING"]);
const matches = (d: DealSummary, f: DealFilter) => {
  switch (f) {
    case "active": return ACTIVE.has(d.stage);
    case "conditional": return d.stage === "CONDITIONAL";
    case "firm": return d.stage === "FIRM";
    case "closing-soon": return ACTIVE.has(d.stage) && !!d.closingDate && new Date(d.closingDate).getTime() - Date.now() < 30 * 864e5;
    case "closed": return d.stage === "CLOSED";
    case "fell-through": return d.stage === "FELL_THROUGH";
    default: return true;
  }
};

/** `mode` lets a demo URL show the loading, empty and error states (?state=…). */
export function createMockData(mode: "normal" | "loading" | "empty" | "error" = "normal"): AgentDataSource {
  const wait = <T,>(value: () => T): Promise<T> => {
    if (mode === "loading") return new Promise(() => {});
    if (mode === "error") return new Promise((_, reject) => setTimeout(() => reject(new Error("Couldn't reach the office server")), 150));
    return new Promise((resolve) => setTimeout(() => resolve(value()), 120));
  };
  const empty = mode === "empty";
  const done = new Set<string>();
  const apply = (t: Task[]) => t.map((x) => (done.has(x.id) ? { ...x, status: "DONE" as const, effective: "DONE" as const } : x));

  return {
    brokerage: () => Promise.resolve(BROKERAGE), // branding never waits on the demo state
    me: () => Promise.resolve(ME),
    agents: () => wait(() => AGENTS.filter((a) => a.id !== ME.id)),
    today: () => wait((): TodayView => {
      const open = empty ? [] : apply(tasks()).filter((t) => t.effective !== "DONE");
      const week = Date.now() + 7 * 864e5;
      return {
        greetingName: ME.name.split(" ")[0]!,
        overdue: open.filter((t) => t.effective === "OVERDUE"),
        dueToday: open.filter((t) => t.effective === "DUE_TODAY"),
        comingUp: open.filter((t) => t.effective !== "OVERDUE" && t.effective !== "DUE_TODAY" && (!t.due || new Date(t.due).getTime() < week)),
        numbers: empty ? { tradesThisYear: 0, closedGci: 0, pipelineGci: 0, paidToMe: 0 } : { tradesThisYear: 14, closedGci: 168400, pipelineGci: 96250, paidToMe: 121300 },
      };
    }),
    deals: (filter) => wait(() => (empty ? [] : DEALS.map(summary).filter((d) => matches(d, filter)))),
    deal: (id) => wait(() => DEALS.find((d) => d.id === id) ?? null),
    tasks: () => wait(() => (empty ? [] : apply(tasks()))),
    setTaskDone: (id, value) => {
      if (value) done.add(id); else done.delete(id);
      return Promise.resolve();
    },
    threads: () => wait(() => (empty ? [] : THREADS)),
    thread: (id) => wait(() => THREADS.find((t) => t.id === id) ?? null),
    sendToOffice: (threadId, text) => {
      const t = THREADS.find((x) => x.id === threadId);
      t?.messages.push({ id: `x${Date.now()}`, from: ME.name, fromOffice: false, at: new Date().toISOString(), text });
      return Promise.resolve();
    },
    createDeal: (input: NewDealInput) => {
      const id = `d${DEALS.length + 1}`;
      const both = input.side === "BOTH";
      DEALS.unshift({
        ...base, id, address: input.address, unit: input.unit, city: input.city, type: input.type, side: input.side,
        representation: input.representation, coAgent: AGENTS.find((a) => a.id === input.coAgentId), stage: "OFFER", price: input.price,
        closingDate: input.closingDate, consent: both ? "MISSING" : "NOT_NEEDED",
        checklist: [
          ...(both ? [item("OFFER", "Multiple representation consent, signed by both clients", "ME", "UPCOMING", day(1), { label: "Upload consent", tab: "documents" })] : []),
          item("OFFER", input.type === "LEASE" ? "Signed Agreement to Lease" : "Signed Agreement of Purchase and Sale", "ME", "UPCOMING", day(2), { label: "Upload", tab: "documents" }),
        ],
        people: input.clientNames.filter(Boolean).map((name, i) => ({ id: `new${i}`, name, role: "Client" })),
        activity: [{ id: "new", at: new Date().toISOString(), who: ME.name, text: "Opened the deal (sample data, this device only)" }],
      });
      return Promise.resolve({ id });
    },
  };
}
