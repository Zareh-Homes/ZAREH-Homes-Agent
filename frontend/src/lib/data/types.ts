/**
 * Types for the agent screens' data. Screens only see these types and the
 * AgentData interface (./index.ts); the mock (./mock.ts) and, later, the real
 * API both implement it, so swapping one for the other touches no screen.
 */

/** The status set used everywhere: always shown as words + colour + icon. */
export type Status = "OVERDUE" | "DUE_TODAY" | "NEEDS_FIX" | "UNSURE" | "WAITING" | "IN_REVIEW" | "DONE" | "UPCOMING";

export type DealType = "SALE" | "LEASE" | "PRE_CON";
export type Side = "SELLER" | "BUYER" | "BOTH" | "LANDLORD" | "TENANT";
/** SINGLE = one side. Both sides: one agent, or two agents from the same brokerage. */
export type Representation = "SINGLE" | "BOTH_ONE_AGENT" | "BOTH_TWO_AGENTS";
export type Stage = "OFFER" | "CONDITIONAL" | "FIRM" | "CLOSING" | "CLOSED" | "FELL_THROUGH";
export type DealTab = "checklist" | "conditions" | "money" | "people" | "documents" | "amendments" | "activity";

export interface BrokerageSettings {
  id: string;
  name: string;
  shortName: string;
  /** Accent colour, #rrggbb */
  accent: string;
  /** Public paths; the files may not exist yet, so screens fall back to the name in text. */
  logoFull: string;
  logoMark: string;
}

export interface Person {
  id: string;
  name: string;
  /** e.g. "Buyer", "Buyer's lawyer", "Co-op agent" */
  role: string;
  company?: string;
  phone?: string;
  email?: string;
  /** A required person we don't have yet */
  missing?: boolean;
}

export interface Agent { id: string; name: string; initials: string }

export interface ChecklistItem {
  id: string;
  stage: Stage;
  title: string;
  owner: "ME" | "OFFICE" | "CLIENT" | "LAWYER" | "OTHER_SIDE";
  /** ISO date-time */
  due?: string;
  /** Base status; overdue / due today are worked out from `due` (see status.ts) */
  status: Status;
  note?: string;
  /** The one action shown on Today and in Tasks */
  action?: { label: string; tab: DealTab };
}

export interface Condition {
  id: string;
  label: string;
  dueAt: string;
  state: "OPEN" | "WAIVED" | "FULFILLED" | "EXPIRED";
  forWhom: string;
}

export interface Deposit {
  id: string;
  label: string;
  amount: number;
  dueAt: string;
  holder: string;
  state: "EXPECTED" | "RECEIVED" | "LATE";
}

export interface DealDocument {
  id: string;
  name: string;
  pages: number;
  status: Status;
  flags: string[];
  uploadedAt?: string;
  required: boolean;
}

export interface Amendment { id: string; date: string; field: string; from: string; to: string; by: string }
export interface ActivityEntry { id: string; at: string; who: string; text: string }

export interface DealSummary {
  id: string;
  tradeNo?: string;
  address: string;
  unit?: string;
  city: string;
  type: DealType;
  side: Side;
  representation: Representation;
  stage: Stage;
  /** Sale price, or monthly rent for a lease */
  price: number;
  closingDate?: string;
  /** Multiple-representation consent; NOT_NEEDED for one side */
  consent: "NOT_NEEDED" | "MISSING" | "SIGNED";
  coAgent?: Agent;
  /** The single most urgent thing, for list cards */
  nextUp?: { title: string; status: Status; due?: string };
}

export interface DealFile extends DealSummary {
  checklist: ChecklistItem[];
  conditions: Condition[];
  deposits: Deposit[];
  /** Shown for reference only; the trade record is the source of truth */
  commission: { label: string; value: string }[];
  people: Person[];
  documents: DealDocument[];
  amendments: Amendment[];
  activity: ActivityEntry[];
}

export interface Task extends ChecklistItem {
  dealId: string;
  dealAddress: string;
  /** Effective status (due dates applied) */
  effective: Status;
}

export interface MyNumbers {
  tradesThisYear: number;
  closedGci: number;
  pipelineGci: number;
  paidToMe: number;
}

export interface TodayView {
  greetingName: string;
  overdue: Task[];
  dueToday: Task[];
  comingUp: Task[];
  numbers: MyNumbers;
}

export interface Message { id: string; from: string; fromOffice: boolean; at: string; text: string }
export interface Thread {
  id: string;
  dealId: string;
  dealAddress: string;
  subject: string;
  unread: boolean;
  messages: Message[];
}

export type DealFilter = "active" | "conditional" | "firm" | "closing-soon" | "closed" | "fell-through" | "all";

export interface NewDealInput {
  type: DealType;
  side: Side;
  representation: Representation;
  coAgentId?: string;
  address: string;
  unit?: string;
  city: string;
  price: number;
  closingDate?: string;
  clientNames: string[];
  otherSideAgent?: string;
  otherSideBrokerage?: string;
}
