import type { DnoAreaId } from "@/lib/postcode/layers";
import { operatorName } from "@/lib/power-cuts/copy";
import type { Operator } from "@/lib/power-cuts/schema";

export const REPORTING_OPERATORS = ["ukpn", "nged", "npg"] as const;
export type ReportingOperator = (typeof REPORTING_OPERATORS)[number];

export type OperatorPage = {
  operator: ReportingOperator;
  slug: string;
  path: string;
  title: string;
  h1: string;
  description: string;
  areas: string;
  faultUrl: string;
  ofgemLabels: readonly string[];
};

export const OPERATOR_PAGES: readonly OperatorPage[] = [
  {
    operator: "ukpn",
    slug: "uk-power-networks",
    path: "/power-cuts/uk-power-networks",
    title: "UK Power Networks power cuts | Grid",
    h1: "UK Power Networks power cuts",
    description:
      "Power cuts reported by UK Power Networks in London, the East of England and the South East, with customers off supply, planned and unplanned incidents, and Ofgem reliability figures. Updated every 15 minutes.",
    areas: "London, the East of England and the South East",
    faultUrl: "https://www.ukpowernetworks.co.uk/power-cut",
    ofgemLabels: ["LPN", "SPN", "EPN"],
  },
  {
    operator: "nged",
    slug: "national-grid-electricity-distribution",
    path: "/power-cuts/national-grid-electricity-distribution",
    title: "National Grid Electricity Distribution power cuts | Grid",
    h1: "National Grid Electricity Distribution power cuts",
    description:
      "Power cuts reported by National Grid Electricity Distribution in the East Midlands, West Midlands, the South West and South Wales, with customers off supply, planned and unplanned incidents, and Ofgem reliability figures. Updated every 15 minutes.",
    areas: "the East Midlands, West Midlands, the South West and South Wales",
    faultUrl: "https://powercuts.nationalgrid.co.uk/power-cut-map",
    ofgemLabels: ["EMID", "WMID", "SWEST", "SWALES"],
  },
  {
    operator: "npg",
    slug: "northern-powergrid",
    path: "/power-cuts/northern-powergrid",
    title: "Northern Powergrid power cuts | Grid",
    h1: "Northern Powergrid power cuts",
    description:
      "Power cuts reported by Northern Powergrid in the North East and Yorkshire, with customers off supply, planned and unplanned incidents, and Ofgem reliability figures. Updated every 15 minutes.",
    areas: "the North East and Yorkshire",
    faultUrl: "https://www.northernpowergrid.com/power-cuts",
    ofgemLabels: ["NPgN", "NPgY"],
  },
];

const DNO_OPERATOR: Record<DnoAreaId, Operator> = {
  "ukpn-east": "ukpn",
  "ukpn-london": "ukpn",
  "ukpn-south-east": "ukpn",
  "nged-east-midlands": "nged",
  "nged-west-midlands": "nged",
  "nged-south-wales": "nged",
  "nged-south-west": "nged",
  "npg-northeast": "npg",
  "npg-yorkshire": "npg",
  enwl: "enw",
  "spen-manweb": "spen",
  "spen-distribution": "spen",
  "ssen-north": "ssen",
  "ssen-southern": "ssen",
};

const FAULT_URL: Record<Operator, string> = {
  ukpn: "https://www.ukpowernetworks.co.uk/power-cut",
  nged: "https://powercuts.nationalgrid.co.uk/power-cut-map",
  npg: "https://www.northernpowergrid.com/power-cuts",
  enw: "https://www.enwl.co.uk/power-cuts",
  spen: "https://www.spenergynetworks.co.uk/pages/power_cuts.aspx",
  ssen: "https://www.ssen.co.uk/power-cuts-emergencies/",
  nie: "https://www.nienetworks.co.uk/power-cuts",
};

export function operatorFromDnoId(id: string | null | undefined): Operator | null {
  if (!id) {
    return null;
  }
  return (DNO_OPERATOR as Record<string, Operator>)[id] ?? null;
}

export function operatorPage(operator: Operator): OperatorPage | null {
  return OPERATOR_PAGES.find((page) => page.operator === operator) ?? null;
}

export function operatorPageBySlug(slug: string): OperatorPage | null {
  return OPERATOR_PAGES.find((page) => page.slug === slug) ?? null;
}

export function officialFaultUrl(operator: Operator): string {
  return FAULT_URL[operator];
}

export function emergencyNumber(operator: Operator): string {
  return operator === "nie" ? "03457 643 643" : "105";
}

export function isReportingOperator(operator: Operator): operator is ReportingOperator {
  return (REPORTING_OPERATORS as readonly string[]).includes(operator);
}

export function operatorCoverageLabel(operator: Operator): string {
  return operatorName(operator);
}
