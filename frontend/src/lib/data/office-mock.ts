/**
 * Mock data for the office admin screens. Fictional people, addresses and
 * amounts. The commission and HST maths here is only to show the layout
 * line by line; the real maths stays in commission-engine/ and the backend.
 */

import type { BankAccountView, BankLine, MoneyLine, OfficeDataSource, QueueItem, ReviewDeal, ReviewFile, TradeRecord } from "./office.ts";
import { AGENTS, BROKERAGE, DEALS } from "./mock.ts";

const H = 36e5;
const at = (hours: number) => new Date(Date.now() + hours * H).toISOString();
const day = (days: number) => at(days * 24);
const cents = (n: number) => Math.round(n * 100) / 100;

const REVIEW: ReviewDeal[] = [
  { id: "d1", address: "42 Wexford Lane", city: "Hamilton", agent: "Maya Okafor", type: "SALE", side: "BUYER", closingDate: day(41), readiness: 62, problems: 1, unsure: 0, toReview: 2 },
  { id: "d2", address: "118 Orchard Hill Drive", city: "Stoney Creek", agent: "Maya Okafor", type: "SALE", side: "SELLER", closingDate: day(6), readiness: 88, problems: 0, unsure: 1, toReview: 1 },
  { id: "d3", address: "7 Birchmount Court", city: "Grimsby", agent: "Maya Okafor", type: "SALE", side: "BOTH", closingDate: day(55), readiness: 40, problems: 2, unsure: 1, toReview: 1 },
  { id: "d4", address: "1550 Lakeshore Mews, Unit 1204", city: "Oakville", agent: "Maya Okafor / Priya Nair", type: "SALE", side: "BOTH", closingDate: day(24), readiness: 95, problems: 0, unsure: 0, toReview: 0 },
  { id: "d6", address: "88 Harbourview Lane, Unit 1607", city: "Toronto", agent: "Maya Okafor", type: "LEASE", side: "TENANT", closingDate: day(14), readiness: 80, problems: 0, unsure: 0, toReview: 1 },
  { id: "d9", address: "301 Fernhill Crescent", city: "Burlington", agent: "Tom Lindqvist", type: "SALE", side: "SELLER", closingDate: day(12), readiness: 71, problems: 1, unsure: 1, toReview: 2 },
];

const FILES: Record<string, ReviewFile> = {
  d1: {
    ...REVIEW[0]!,
    documents: [
      { id: "f2", name: "Deposit receipt", pages: 1, status: "NEEDS_FIX", required: true, flags: [], uploadedAt: day(-2), findings: [
        { id: "n1", result: "PROBLEM", text: "Deposit shows $30,000. The APS says $35,000.", page: 1 },
        { id: "n2", result: "PASS", text: "Payee is the listing brokerage's trust account.", page: 1 },
      ] },
      { id: "f1", name: "Agreement of Purchase and Sale", pages: 7, status: "IN_REVIEW", required: true, flags: [], uploadedAt: day(-4), findings: [
        { id: "n3", result: "PASS", text: "All parties have signed and initialled.", page: 7 },
        { id: "n4", result: "PASS", text: "Closing date and price match the trade record.", page: 1 },
        { id: "n5", result: "PASS", text: "Financing condition has a deadline.", page: 5 },
      ] },
      { id: "f3", name: "Buyer Representation Agreement", pages: 4, status: "IN_REVIEW", required: true, flags: [], uploadedAt: day(-4), findings: [
        { id: "n6", result: "PASS", text: "Signed by both buyers before the offer date.", page: 4 },
      ] },
    ],
  },
  d2: {
    ...REVIEW[1]!,
    documents: [
      { id: "f6", name: "Agreement of Purchase and Sale", pages: 8, status: "IN_REVIEW", required: true, flags: [], uploadedAt: day(-15), findings: [
        { id: "n7", result: "PASS", text: "All signatures present.", page: 8 },
        { id: "n8", result: "UNSURE", text: "Handwritten change to the chattels list on page 6 is hard to read. Check it against the listing.", page: 6 },
      ] },
      { id: "f7", name: "Waiver: financing", pages: 1, status: "DONE", required: true, flags: [], uploadedAt: day(-8), findings: [{ id: "n9", result: "PASS", text: "Waiver signed and dated before the deadline.", page: 1 }] },
    ],
  },
};
for (const r of REVIEW) FILES[r.id] ??= { ...r, documents: [{ id: `${r.id}-doc`, name: "Agreement of Purchase and Sale", pages: 7, status: "IN_REVIEW", required: true, flags: [], uploadedAt: day(-3), findings: [{ id: `${r.id}-n`, result: "PASS", text: "All signatures present.", page: 7 }] }] };

function tradeRecord(dealId: string): TradeRecord | null {
  const deal = DEALS.find((d) => d.id === dealId);
  if (!deal || deal.type === "LEASE" || deal.type === "PRE_CON") return null;
  const rate = 0.025;
  const gci = cents(deal.price * rate);
  const hst = cents(gci * 0.13);
  const split = 0.85;
  const agentShare = cents(gci * split);
  const brokerShare = cents(gci - agentShare);
  const fees = 399 + 125;
  const feesHst = cents(fees * 0.13);
  const agentHst = cents(agentShare * 0.13);
  const payout = cents(agentShare + agentHst - fees - feesHst);
  const brokerageLines: MoneyLine[] = [
    { label: "Sale price", amount: deal.price },
    { label: "Commission", how: `${(rate * 100).toFixed(1)}% of the sale price`, amount: gci },
    { label: "HST on commission", how: "13% of the commission", amount: hst },
    { label: "Total to invoice", amount: cents(gci + hst), kind: "total" },
  ];
  const agentLines: MoneyLine[] = [
    { label: "Commission", amount: gci },
    { label: "Agent share", how: `${split * 100}% split (sample plan)`, amount: agentShare },
    { label: "Brokerage share", how: `${cents((1 - split) * 100)}% split`, amount: brokerShare },
    { label: "HST on agent share", how: "13% of the agent share", amount: agentHst },
    { label: "Transaction fee", how: "Sample fee", amount: -399, kind: "less" },
    { label: "E&O insurance", how: "Sample fee", amount: -125, kind: "less" },
    { label: "HST on fees", how: "13% of the fees", amount: -feesHst, kind: "less" },
    { label: "Payout to agent", amount: payout, kind: "total" },
  ];
  return {
    dealId, tradeNo: deal.tradeNo ?? "KW-2026-0150", address: `${deal.address}, ${deal.city}`, city: deal.city, agent: "Maya Okafor", side: deal.side,
    closingDate: deal.closingDate ?? day(30), brokerageLines, agentLines,
    invoice: {
      number: "INV-2026-0138", date: new Date().toISOString(), billTo: ["Varga & Doyle LLP", "Attn: Ines Varga", "21 Sample Street, Hamilton ON"],
      lines: [{ label: `Commission, ${deal.address}`, amount: gci }, { label: "HST (13%)", amount: hst }],
      hstNumber: "000000000 RT0001 (sample)", status: "DRAFT",
    },
  };
}

const bank = (key: BankAccountView["key"], lines: BankLine[], name: string, number: string, balance: number): BankAccountView => ({ key, name, number, balance, lines });
const ACCOUNTS: Record<string, BankAccountView> = {
  trust: bank("trust", [
    { id: "b1", date: day(-3), description: "DEPOSIT  BAYFRONT REALTY TRUST", amount: 35000, state: "SUGGESTED", suggestion: { label: "Deposit, 42 Wexford Lane", dealAddress: "42 Wexford Lane", confidence: 96 } },
    { id: "b2", date: day(-2), description: "DEPOSIT  CHQ 004417", amount: 60000, state: "SUGGESTED", suggestion: { label: "Deposit, 7 Birchmount Court", dealAddress: "7 Birchmount Court", confidence: 71 } },
    { id: "b3", date: day(-2), description: "ETRF  UNKNOWN SENDER", amount: 12500, state: "EXCEPTION", suggestion: null },
    { id: "b4", date: day(-9), description: "DEPOSIT  CHQ 004390", amount: 40000, state: "MATCHED", suggestion: { label: "Deposit, 1550 Lakeshore Mews", dealAddress: "1550 Lakeshore Mews", confidence: 99 } },
  ], "Real estate trust account", "…4821", 187500),
  commission: bank("commission", [
    { id: "b5", date: day(-1), description: "WIRE IN  VARGA DOYLE LLP", amount: 26128.43, state: "SUGGESTED", suggestion: { label: "Invoice INV-2026-0138", dealAddress: "118 Orchard Hill Drive", confidence: 92 } },
    { id: "b6", date: day(-5), description: "DEPOSIT  CHQ 118820", amount: 9040, state: "EXCEPTION", suggestion: null },
  ], "Commission trust account", "…2203", 35168.43),
  general: bank("general", [
    { id: "b7", date: day(-2), description: "PAD  OFFICE LEASE", amount: -3150, state: "MATCHED", suggestion: { label: "Rent, December", confidence: 99 } },
    { id: "b8", date: day(-1), description: "POS  SAMPLE SOFTWARE CO", amount: -89.5, state: "SUGGESTED", suggestion: { label: "Software subscription", confidence: 64 } },
  ], "General account", "…7716", 48210.2),
};

const QUEUE: QueueItem[] = [
  { id: "q1", kind: "REVIEW", title: "Review 118 Orchard Hill Drive", why: "Closing in 6 days. One document is unsure.", status: "UNSURE", due: day(2), action: { label: "Open review", href: "/ui/office/review/d2" } },
  { id: "q2", kind: "BANK", title: "Match $12,500 e-transfer", why: "No deal matches this deposit. It sits in trust until matched.", status: "NEEDS_FIX", action: { label: "Open banking", href: "/ui/office/banking?account=trust" } },
  { id: "q3", kind: "INVOICE", title: "Send invoice INV-2026-0138", why: "Drafted from the trade record. Waiting for your OK.", status: "DUE_TODAY", due: at(4), action: { label: "Preview invoice", href: "/ui/office/trade-record/d2" } },
  { id: "q4", kind: "QUESTION", title: "Maya asks: deposit receipt amount", why: "Agent question on 42 Wexford Lane, 3 hours ago.", status: "WAITING", statusLabel: "Waiting on you", action: { label: "Answer", href: "/ui/office/inbox" } },
  { id: "q5", kind: "REVIEW", title: "Review 42 Wexford Lane", why: "Deposit receipt doesn't match the offer.", status: "NEEDS_FIX", action: { label: "Open review", href: "/ui/office/review/d1" } },
  { id: "q6", kind: "EXPENSE", title: "Is this an expense? $89.50", why: "Bank line looks like a software subscription (64% sure).", status: "UNSURE", action: { label: "Check", href: "/ui/office/banking?account=general" } },
  { id: "q7", kind: "EMAIL", title: "Reply to Varga & Doyle LLP", why: "Lawyer asked for the closing package. A reply is drafted.", status: "IN_REVIEW", statusLabel: "Draft ready", action: { label: "Review draft", href: "/ui/office/inbox" } },
  { id: "q8", kind: "MONTH_END", title: "December close: 3 steps left", why: "Month ends in 15 days.", status: "UPCOMING", action: { label: "Open books", href: "/ui/office/books" } },
];

export function createOfficeMock(mode: "normal" | "loading" | "empty" | "error" = "normal"): OfficeDataSource {
  const wait = <T,>(v: () => T): Promise<T> => {
    if (mode === "loading") return new Promise(() => {});
    if (mode === "error") return new Promise((_, rej) => setTimeout(() => rej(new Error("Couldn't reach the office server")), 150));
    return new Promise((res) => setTimeout(() => res(v()), 120));
  };
  const empty = mode === "empty";
  return {
    brokerage: () => Promise.resolve(BROKERAGE),
    queue: () => wait(() => (empty ? [] : QUEUE)),
    reviewDeals: () => wait(() => (empty ? [] : REVIEW)),
    reviewFile: (id) => wait(() => FILES[id] ?? null),
    tradeRecord: (id) => wait(() => tradeRecord(id)),
    bankAccount: (key) => wait(() => (empty ? { ...ACCOUNTS[key]!, lines: [] } : ACCOUNTS[key]!)),
    books: () => wait(() => ({
      period: "December 2026",
      closeChecklist: [
        { id: "m1", title: "All bank statements imported", status: "DONE", owner: "Grace" },
        { id: "m2", title: "Every bank line matched or explained", status: "NEEDS_FIX", owner: "Grace" },
        { id: "m3", title: "Trust reconciliation prepared", status: "IN_REVIEW", owner: "Grace" },
        { id: "m4", title: "Broker signs the trust reconciliation", status: "WAITING", owner: "Victor (broker)" },
        { id: "m5", title: "HST worksheet checked", status: "UPCOMING", owner: "Grace" },
      ],
      reconciliation: [
        { label: "Bank balance, real estate trust", amount: 187500 },
        { label: "Add: deposits not yet in the bank", amount: 0 },
        { label: "Less: cheques not yet cashed", amount: -12500, kind: "less" },
        { label: "Adjusted bank balance", amount: 175000, kind: "total" },
        { label: "Trust ledger total", amount: 175000 },
        { label: "Difference", amount: 0, kind: "total" },
      ],
      reconciliationSigned: false,
      pnl: {
        revenue: [{ label: "Brokerage share of commission", amount: 41820 }, { label: "Transaction fees", amount: 5985 }, { label: "Agent monthly fees", amount: 3576 }],
        expenses: [{ label: "Office lease", amount: 3150 }, { label: "Software", amount: 1190 }, { label: "Insurance", amount: 1875 }, { label: "Marketing", amount: 2400 }],
      },
      hst: [
        { label: "HST collected", amount: 7420.15 }, { label: "Less: input tax credits", amount: -1180.4, kind: "less" }, { label: "HST owing", amount: 6239.75, kind: "total" },
      ],
    })),
    agents: () => wait(() => (empty ? [] : [
      { id: "a1", name: AGENTS[0]!.name, status: "ACTIVE", onboardingDone: 9, onboardingTotal: 9, owing: 0, recoExpiry: "2027-03-31", insuranceExpiry: "2027-06-30", openDeals: 6 },
      { id: "a2", name: AGENTS[1]!.name, status: "ACTIVE", onboardingDone: 9, onboardingTotal: 9, owing: 1450, recoExpiry: "2027-01-15", insuranceExpiry: "2027-01-31", openDeals: 3 },
      { id: "a3", name: AGENTS[2]!.name, status: "ACTIVE", onboardingDone: 9, onboardingTotal: 9, owing: 0, recoExpiry: "2026-12-31", insuranceExpiry: "2027-09-30", openDeals: 2 },
      { id: "a4", name: "Leona Whitcombe", status: "ONBOARDING", onboardingDone: 4, onboardingTotal: 9, owing: 0, recoExpiry: "2027-08-31", insuranceExpiry: "2027-08-31", openDeals: 0 },
    ])),
    emails: () => wait(() => (empty ? [] : [
      { id: "e1", from: "Ines Varga", fromRole: "Seller's lawyer, Varga & Doyle LLP", subject: "Closing package for 118 Orchard Hill", receivedAt: at(-5), unread: true,
        body: "Hi, could you send the statement of adjustments figures and confirm the commission amount for closing? Thanks, Ines",
        match: { dealId: "d2", address: "118 Orchard Hill Drive", confidence: 94 },
        draft: "Hi Ines,\n\nThanks for reaching out. The commission invoice for 118 Orchard Hill Drive will come to you separately once the broker has approved it. We'll send the closing package by end of day tomorrow.\n\nBest,\nGrace, Kingsway office" },
      { id: "e2", from: "Rita Moreau", fromRole: "Listing agent, Bayfront Realty", subject: "Corrected deposit receipt", receivedAt: at(-1), unread: true,
        body: "Attached is the corrected deposit receipt for 42 Wexford Lane.",
        match: { dealId: "d1", address: "42 Wexford Lane", confidence: 88 },
        draft: "Hi Rita,\n\nThank you, got it. We'll check it against the offer and let Maya know.\n\nBest,\nGrace, Kingsway office" },
      { id: "e3", from: "Sample Insurance Co.", fromRole: "Vendor", subject: "Policy renewal notice", receivedAt: at(-30), unread: false, body: "Your errors and omissions policy renews on January 31.", match: null, draft: "" },
    ])),
    settings: () => wait(() => ({
      brokerage: { ...BROKERAGE, legalName: "Kingsway Real Estate Brokerage Inc. (sample)", address: "100 Sample Road, Etobicoke ON", hstNumber: "000000000 RT0001", recoRegistration: "Sample 0000000", brokerOfRecord: "Victor Haddad" },
      fees: [{ label: "Transaction fee", amount: "$399", when: "Per deal (sample)" }, { label: "E&O insurance", amount: "$125", when: "Per deal (sample)" }, { label: "Agent monthly fee", amount: "$149 + HST", when: "Monthly" }],
      templates: [
        { key: "sale-buyer", label: "Sale · buyer side", items: [{ title: "Signed Agreement of Purchase and Sale", owner: "Agent", when: "At offer" }, { title: "Deposit receipt", owner: "Agent", when: "2 days after offer" }, { title: "FINTRAC ID for buyers", owner: "Agent", when: "Before firm" }, { title: "Buyer's lawyer details", owner: "Agent", when: "Before firm" }] },
        { key: "sale-seller", label: "Sale · seller side", items: [{ title: "Listing Agreement", owner: "Agent", when: "At listing" }, { title: "Signed Agreement of Purchase and Sale", owner: "Agent", when: "At offer" }, { title: "Waivers: all conditions", owner: "Agent", when: "At firm" }] },
        { key: "lease-tenant", label: "Lease · tenant side", items: [{ title: "Agreement to Lease", owner: "Agent", when: "At offer" }, { title: "First and last month's rent", owner: "Agent", when: "At firm" }] },
      ],
      reminders: [{ label: "Document needs fixing", timing: "Next morning, then every 2 days" }, { label: "Condition deadline", timing: "48 h, 24 h and 4 h before" }, { label: "Closing", timing: "7 days and 2 days before" }],
      skyslope: { connected: false },
      akbarSources: [{ name: "Brokerage policy manual", status: "DONE", statusLabel: "Added" }, { name: "FAQ from escalated questions", status: "WAITING", statusLabel: "Empty" }, { name: "OREA forms guide", status: "UPCOMING", statusLabel: "Not added" }],
    })),
  };
}
