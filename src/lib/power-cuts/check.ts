import { formatGrouped } from "@/lib/format/quantity";
import { operatorName, POWER_CUTS_CALL_105, POWER_CUTS_CALL_NI } from "@/lib/power-cuts/copy";
import { incidentCoversQuery, isNorthernIrelandQuery, parseAreaQuery, type AreaQuery } from "@/lib/power-cuts/match";
import { restorationLabel, startedLabel } from "@/lib/power-cuts/model";
import {
  emergencyNumber,
  officialFaultUrl,
  operatorFromDnoId,
  operatorPage,
} from "@/lib/power-cuts/operators";
import type { Operator, PowerCut, PowerCutsSnapshot, SourceReport } from "@/lib/power-cuts/schema";

export type AreaCheckIncident = {
  id: string;
  operator: Operator;
  operatorLabel: string;
  kind: PowerCut["kind"];
  customersOff: number | null;
  startedLabel: string;
  restorationLabel: string;
  postcodes: string[];
};

export type AreaCheckResult =
  | { status: "invalid"; message: string }
  | { status: "unavailable"; message: string }
  | { status: "unknown"; message: string; query: AreaQuery }
  | {
      status: "needs_full_postcode";
      message: string;
      query: AreaQuery;
    }
  | {
      status: "uncovered";
      query: AreaQuery;
      operator: Operator;
      operatorLabel: string;
      headline: string;
      detail: string;
      emergency: string;
      faultUrl: string;
      pagePath: string | null;
    }
  | {
      status: "clear";
      query: AreaQuery;
      operator: Operator;
      operatorLabel: string;
      headline: string;
      detail: string;
      emergency: string;
      faultUrl: string;
      pagePath: string | null;
    }
  | {
      status: "affected";
      query: AreaQuery;
      operator: Operator;
      operatorLabel: string;
      headline: string;
      detail: string;
      emergency: string;
      faultUrl: string;
      pagePath: string | null;
      incidents: AreaCheckIncident[];
    };

export type AreaLookup = {
  status: "found" | "not_found" | "unavailable";
  dnoId: string | null;
};

function sourceIncluded(report: SourceReport): boolean {
  return report.status === "ok" || report.status === "stale";
}

function listed(incident: PowerCut, now: Date): AreaCheckIncident {
  return {
    id: incident.id,
    operator: incident.operator,
    operatorLabel: operatorName(incident.operator),
    kind: incident.kind,
    customersOff: incident.customersOff,
    startedLabel: startedLabel(incident.startedAt, now),
    restorationLabel: restorationLabel(incident.estimatedRestorationAt),
    postcodes: incident.postcodes,
  };
}

function operatorLinks(operator: Operator): {
  operatorLabel: string;
  emergency: string;
  faultUrl: string;
  pagePath: string | null;
} {
  return {
    operatorLabel: operatorName(operator),
    emergency: emergencyNumber(operator),
    faultUrl: officialFaultUrl(operator),
    pagePath: operatorPage(operator)?.path ?? null,
  };
}

function uncoveredCopy(operator: Operator): { headline: string; detail: string; emergencyLine: string } {
  const name = operatorName(operator);
  if (operator === "nie") {
    return {
      headline: `${name}'s feed is not included on Grid.`,
      detail: `Grid cannot say whether a reported incident affects this postcode. ${POWER_CUTS_CALL_NI}. Check ${name}'s official fault page.`,
      emergencyLine: POWER_CUTS_CALL_NI,
    };
  }
  if (operator === "ssen") {
    return {
      headline: `${name}'s feed is not included on Grid.`,
      detail: `Grid cannot say whether a reported incident affects this postcode. ${POWER_CUTS_CALL_105}. Check ${name}'s official fault page.`,
      emergencyLine: POWER_CUTS_CALL_105,
    };
  }
  return {
    headline: `${name}'s feed is not yet included on Grid.`,
    detail: `Grid cannot say whether a reported incident affects this postcode. ${POWER_CUTS_CALL_105}. Check ${name}'s official fault page.`,
    emergencyLine: POWER_CUTS_CALL_105,
  };
}

export function checkPowerCutsInArea(input: {
  raw: string;
  lookup: AreaLookup;
  snapshot: PowerCutsSnapshot | null;
  now: Date;
}): AreaCheckResult {
  const query = parseAreaQuery(input.raw);
  if (!query) {
    return { status: "invalid", message: "Enter a UK postcode or outward code, for example SW1A 1AA or HU11." };
  }
  if (isNorthernIrelandQuery(query)) {
    const copy = uncoveredCopy("nie");
    return {
      status: "uncovered",
      query,
      operator: "nie",
      ...operatorLinks("nie"),
      headline: copy.headline,
      detail: copy.detail,
    };
  }
  if (input.lookup.status === "unavailable") {
    return { status: "unavailable", message: "The postcode lookup is not available. Try again shortly, or call 105 if your power is off." };
  }
  if (input.lookup.status === "not_found") {
    return {
      status: "unknown",
      query,
      message: "That postcode was not found. Check the code, or call 105 if your power is off.",
    };
  }
  const operator = operatorFromDnoId(input.lookup.dnoId);
  if (!operator) {
    if (query.kind !== "full") {
      return {
        status: "needs_full_postcode",
        query,
        message: "This outward code covers more than one network, or the network could not be identified. Enter a full postcode.",
      };
    }
    return {
      status: "unknown",
      query,
      message: "The network operator for that postcode could not be identified. Call 105 if your power is off.",
    };
  }
  const links = operatorLinks(operator);
  if (!input.snapshot) {
    return { status: "unavailable", message: "The power-cut snapshot is not yet available. Call 105 if your power is off." };
  }
  if (!sourceIncluded(input.snapshot.sources[operator])) {
    const copy = uncoveredCopy(operator);
    return {
      status: "uncovered",
      query,
      operator,
      ...links,
      headline: copy.headline,
      detail: copy.detail,
    };
  }
  const matches = input.snapshot.incidents.filter(
    (incident) => incident.status === "active" && incident.operator === operator && incidentCoversQuery(incident.postcodes, query),
  );
  if (matches.length === 0) {
    return {
      status: "clear",
      query,
      operator,
      ...links,
      headline: `No reported incident in this snapshot lists ${query.label}.`,
      detail: `${links.operatorLabel} covers this postcode. This is not a check of every property. If your power is off, call 105.`,
    };
  }
  const customers = matches.map((incident) => incident.customersOff).filter((value): value is number => value != null);
  const customerText =
    customers.length === 0
      ? "customer counts are not published"
      : `${formatGrouped(customers.reduce((sum, value) => sum + value, 0), 0)} customers off supply, where a count is published`;
  return {
    status: "affected",
    query,
    operator,
    ...links,
    headline:
      matches.length === 1
        ? `A reported incident lists ${query.label}.`
        : `${formatGrouped(matches.length, 0)} reported incidents list ${query.label}.`,
    detail: `${links.operatorLabel} covers this postcode. ${customerText}.`,
    incidents: matches.map((incident) => listed(incident, input.now)),
  };
}
