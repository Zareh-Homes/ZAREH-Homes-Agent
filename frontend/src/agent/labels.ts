/** Plain-words labels for deal fields, shared by the agent screens. */

import type { DealSummary, DealType, Representation, Side, Stage } from "../lib/data/types.ts";

export const BASE = "/ui/agent";

export const TYPE_LABEL: Record<DealType, string> = { SALE: "Sale", LEASE: "Lease", PRE_CON: "Pre-construction" };
export const SIDE_LABEL: Record<Side, string> = { SELLER: "Seller side", BUYER: "Buyer side", BOTH: "Both sides", LANDLORD: "Landlord side", TENANT: "Tenant side" };
export const REP_LABEL: Record<Representation, string> = { SINGLE: "One side", BOTH_ONE_AGENT: "Both sides · just me", BOTH_TWO_AGENTS: "Both sides · two agents" };
export const STAGE_LABEL: Record<Stage, string> = { OFFER: "Offer", CONDITIONAL: "Conditional", FIRM: "Firm", CLOSING: "Closing", CLOSED: "Closed", FELL_THROUGH: "Not proceeding" };

const SALE_STAGES: Stage[] = ["OFFER", "CONDITIONAL", "FIRM", "CLOSING", "CLOSED"];
export function stagesFor(d: Pick<DealSummary, "type" | "stage">) {
  const labels = d.type === "LEASE" ? ["Offer", "Accepted", "Firm", "Move-in", "Done"] : ["Offer", "Conditional", "Firm", "Closing", "Closed"];
  return { labels, current: Math.max(0, SALE_STAGES.indexOf(d.stage)) };
}

export const address = (d: Pick<DealSummary, "address" | "unit">) => (d.unit ? `${d.address}, Unit ${d.unit}` : d.address);
