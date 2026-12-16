import { elexonBmrsAttribution } from "@/lib/attribution";
import type { WarningKind } from "@/lib/warnings/schema";

export const WARNINGS_TITLE = "GB grid warnings and margin notices | Grid";
export const WARNINGS_DESCRIPTION =
  "Electricity Margin Notices for Great Britain from Elexon BMRS: whether one is in force, each notice day, and generation excluded by constraints.";
export const WARNINGS_H1 = "Are there any grid warnings in force?";
export const WARNINGS_STANDFIRST =
  "Electricity Margin Notices and the other adequacy warnings NESO sends through Elexon BMRS. A margin notice asks the market for a larger cushion. It is not a blackout warning.";

export const EXPLAINER_TITLE = "Grid margin notices explained: is GB at risk? | Grid";
export const EXPLAINER_DESCRIPTION =
  "What an Electricity Margin Notice is, why constraints can shrink the margin, and what NESO's Winter Outlook 2026/27 said about spare capacity.";
export const EXPLAINER_H1 = "What is an Electricity Margin Notice?";
export const EXPLAINER_STANDFIRST =
  "NESO's routine signal asking generators and suppliers for more spare capacity. It is not a warning that the lights are about to go out.";

export const NO_ACTIVE = "No active grid warnings.";
export const WARNINGS_UNAVAILABLE =
  "Not yet available. The warnings archive could not be read. This is not a report that no warning is in force.";
export const WINTER_OUTLOOK_URL =
  "https://www.neso.energy/news/britains-electricity-supplies-expected-remain-secure-winter";
export const WINTER_OUTLOOK_DOCUMENT = "https://www.neso.energy/document/388726/download";

export const KIND_LABEL: Record<WarningKind, string> = {
  electricity_margin_notice: "Electricity Margin Notice",
  high_risk_of_demand_reduction: "High Risk of Demand Reduction",
  capacity_market_notice: "Capacity Market Notice",
  negative_reserve: "Negative reserve",
  demand_control: "Demand control imminent",
};

export function warningsAttribution(year: number): string {
  return elexonBmrsAttribution(year);
}

export const ACTION_LABEL = {
  issue: "Issued",
  revision: "Revision",
  cancellation: "Cancellation",
} as const;

export const NEXT_LINKS = [
  { href: "/system/constraints", label: "Constraint costs" },
  { href: "/system/balancing", label: "Balancing costs" },
  { href: "/today", label: "Electricity today" },
  { href: "/power-cuts", label: "Power cuts" },
  { href: "/explained/grid-margin-notices", label: "What a margin notice means" },
] as const;
