/**
 * The office admin screens' data layer: types, the OfficeDataSource
 * interface and its hook. The mock (office-mock.ts) implements it today;
 * the real API implements the same interface later.
 */

import { createContext, useContext } from "react";
import { useLoadable, type Loadable } from "./index.ts";
import type { BrokerageSettings, DealDocument, DealType, Side, Status } from "./types.ts";

export type QueueKind = "REVIEW" | "BANK" | "INVOICE" | "EXPENSE" | "QUESTION" | "EMAIL" | "MONTH_END";

export interface QueueItem {
  id: string;
  kind: QueueKind;
  title: string;
  /** Why it's in the queue, in one line */
  why: string;
  status: Status;
  statusLabel?: string;
  due?: string;
  action: { label: string; href: string };
}

export interface ReviewDeal {
  id: string;
  address: string;
  city: string;
  agent: string;
  type: DealType;
  side: Side;
  closingDate?: string;
  /** 0–100: share of required items that pass */
  readiness: number;
  problems: number;
  unsure: number;
  toReview: number;
}

export interface Finding {
  id: string;
  result: "PASS" | "PROBLEM" | "UNSURE";
  text: string;
  page?: number;
}

export interface ReviewDoc extends DealDocument {
  findings: Finding[];
}

export interface ReviewFile extends ReviewDeal {
  documents: ReviewDoc[];
}

export interface MoneyLine {
  label: string;
  /** How it's worked out, shown under the label */
  how?: string;
  amount: number;
  kind?: "total" | "less";
}

export interface TradeRecord {
  dealId: string;
  tradeNo: string;
  address: string;
  city: string;
  agent: string;
  side: Side;
  closingDate: string;
  brokerageLines: MoneyLine[];
  agentLines: MoneyLine[];
  invoice: {
    number: string;
    date: string;
    billTo: string[];
    lines: { label: string; amount: number }[];
    hstNumber: string;
    status: "DRAFT" | "SENT" | "PAID";
  };
}

export type AccountKey = "trust" | "commission" | "general";

export interface BankLine {
  id: string;
  date: string;
  description: string;
  amount: number;
  /** null = no match found: an exception */
  suggestion: { label: string; dealAddress?: string; confidence: number } | null;
  state: "SUGGESTED" | "MATCHED" | "EXCEPTION";
}

export interface BankAccountView {
  key: AccountKey;
  name: string;
  number: string;
  balance: number;
  lines: BankLine[];
}

export interface BooksView {
  period: string;
  closeChecklist: { id: string; title: string; status: Status; owner: string }[];
  reconciliation: { label: string; amount: number; kind?: "total" | "less" }[];
  reconciliationSigned: boolean;
  pnl: { revenue: { label: string; amount: number }[]; expenses: { label: string; amount: number }[] };
  hst: MoneyLine[];
}

export interface OfficeAgent {
  id: string;
  name: string;
  status: "ACTIVE" | "ONBOARDING";
  onboardingDone: number;
  onboardingTotal: number;
  owing: number;
  recoExpiry: string;
  insuranceExpiry: string;
  openDeals: number;
}

export interface OfficeEmail {
  id: string;
  from: string;
  fromRole: string;
  subject: string;
  receivedAt: string;
  body: string;
  match: { dealId: string; address: string; confidence: number } | null;
  draft: string;
  unread: boolean;
}

export interface OfficeSettings {
  brokerage: BrokerageSettings & { legalName: string; address: string; hstNumber: string; recoRegistration: string; brokerOfRecord: string };
  fees: { label: string; amount: string; when: string }[];
  templates: { key: string; label: string; items: { title: string; owner: string; when: string }[] }[];
  reminders: { label: string; timing: string }[];
  skyslope: { connected: boolean; lastSync?: string };
  akbarSources: { name: string; status: Status; statusLabel: string }[];
}

export interface OfficeDataSource {
  brokerage(): Promise<BrokerageSettings>;
  queue(): Promise<QueueItem[]>;
  reviewDeals(): Promise<ReviewDeal[]>;
  reviewFile(id: string): Promise<ReviewFile | null>;
  tradeRecord(dealId: string): Promise<TradeRecord | null>;
  bankAccount(key: AccountKey): Promise<BankAccountView>;
  books(): Promise<BooksView>;
  agents(): Promise<OfficeAgent[]>;
  emails(): Promise<OfficeEmail[]>;
  settings(): Promise<OfficeSettings>;
}

export const OfficeDataContext = createContext<OfficeDataSource | null>(null);

export function useOfficeData<T>(load: (s: OfficeDataSource) => Promise<T>, key: string): Loadable<T> & { reload: () => void } {
  const source = useContext(OfficeDataContext);
  if (!source) throw new Error("No office data source");
  return useLoadable(source, load, key);
}
