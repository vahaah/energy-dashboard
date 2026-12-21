import { displayedPercents, largestRemainder } from "@/lib/display-rounding";
import { formatGrouped } from "@/lib/format/quantity";
import { areaName } from "@/lib/power-cuts/areas";
import { NO_POWER_CUTS, operatorName } from "@/lib/power-cuts/copy";
import { formatLondon } from "@/lib/london-time";
import {
  POWER_CUTS_FRESH_MS,
  restorationLabel,
  sortIncidents,
  startedLabel,
  type ListedIncident,
  type PowerCutsFreshness,
} from "@/lib/power-cuts/model";
import type { OfgemCiCml } from "@/lib/power-cuts/ofgem";
import { operatorPage, type ReportingOperator } from "@/lib/power-cuts/operators";
import type { Area, PowerCut, PowerCutsSnapshot, SourceReport } from "@/lib/power-cuts/schema";

export type OperatorAreaRow = {
  area: Area;
  label: string;
  incidents: number;
  customers: number | null;
  customersShown: number | null;
  unplanned: number;
  planned: number;
};

export type OperatorPageModel = {
  operator: ReportingOperator;
  name: string;
  reporting: boolean;
  sourceStatus: SourceReport["status"];
  freshness: PowerCutsFreshness;
  asOf: string | null;
  asOfDateTime: string | null;
  freshnessDetail: string | null;
  answer: string;
  incidents: number;
  customersOff: number | null;
  customersShown: number | null;
  customersPartial: boolean;
  unplanned: number;
  planned: number;
  unplannedPercent: number;
  plannedPercent: number;
  rows: OperatorAreaRow[];
  list: ListedIncident[];
  ofgem: Array<OfgemCiCml["rows"][number]>;
};

function included(report: SourceReport): boolean {
  return report.status === "ok" || report.status === "stale";
}

export function operatorFreshness(
  report: SourceReport,
  snapshotFetchedAt: string,
  now: Date,
): { state: PowerCutsFreshness; asOf: string | null; asOfDateTime: string | null; detail: string | null } {
  if (!included(report)) {
    return { state: "missing", asOf: null, asOfDateTime: null, detail: null };
  }
  const stamp = report.fetchedAt ?? snapshotFetchedAt;
  const fetched = new Date(stamp);
  const asOfDateTime = Number.isNaN(fetched.getTime()) ? null : stamp;
  const asOf = asOfDateTime ? formatLondon(fetched) : null;
  const aged = asOfDateTime != null && now.getTime() - fetched.getTime() > POWER_CUTS_FRESH_MS;
  if (report.status === "stale" || aged) {
    return {
      state: "stale",
      asOf,
      asOfDateTime,
      detail: "This operator feed was not updated. The figures are from the last successful fetch.",
    };
  }
  return { state: "current", asOf, asOfDateTime, detail: null };
}

function customersOf(incidents: readonly PowerCut[]): { total: number | null; partial: boolean } {
  const published = incidents.map((incident) => incident.customersOff).filter((value): value is number => value != null);
  return {
    total: published.length === 0 ? null : published.reduce((sum, value) => sum + value, 0),
    partial: incidents.some((incident) => incident.customersOff == null),
  };
}

export function operatorAreaRows(incidents: readonly PowerCut[]): OperatorAreaRow[] {
  const groups = new Map<Area, PowerCut[]>();
  for (const incident of incidents) {
    const list = groups.get(incident.area);
    if (list) {
      list.push(incident);
    } else {
      groups.set(incident.area, [incident]);
    }
  }
  const areas = [...groups.keys()];
  const rawCustomers = areas.map((area) => {
    const rows = groups.get(area) ?? [];
    const published = rows.map((row) => row.customersOff).filter((value): value is number => value != null);
    return published.length === 0 ? null : published.reduce((sum, value) => sum + value, 0);
  });
  const displayed = largestRemainder(
    rawCustomers.map((value) => value ?? 0),
    1,
  );
  return areas.map((area, index) => {
    const rows = groups.get(area) ?? [];
    const customers = rawCustomers[index] ?? null;
    return {
      area,
      label: areaName(area),
      incidents: rows.length,
      customers,
      customersShown: customers == null ? null : (displayed[index] ?? 0),
      unplanned: rows.filter((row) => row.kind === "unplanned").length,
      planned: rows.filter((row) => row.kind === "planned").length,
    };
  });
}

export function buildOperatorPageModel(
  operator: ReportingOperator,
  snapshot: PowerCutsSnapshot,
  now: Date,
  ofgem: OfgemCiCml | null,
): OperatorPageModel {
  const page = operatorPage(operator);
  const report = snapshot.sources[operator];
  const reporting = included(report);
  const incidents = reporting
    ? snapshot.incidents.filter((incident) => incident.status === "active" && incident.operator === operator)
    : [];
  const counts = customersOf(incidents);
  const unplanned = incidents.filter((incident) => incident.kind === "unplanned").length;
  const planned = incidents.filter((incident) => incident.kind === "planned").length;
  const percents =
    incidents.length === 0 ? [0, 0] : displayedPercents([(unplanned / incidents.length) * 100, (planned / incidents.length) * 100]);
  const rows = incidents.length === 0 ? [] : operatorAreaRows(incidents);
  const customersShown = rows.every((row) => row.customersShown == null)
    ? counts.total
    : rows.reduce((sum, row) => sum + (row.customersShown ?? 0), 0);
  const name = operatorName(operator);
  const freshness = operatorFreshness(report, snapshot.fetchedAt, now);
  let answer: string;
  if (!reporting) {
    answer = `${name}'s feed is not included on Grid.`;
  } else if (incidents.length === 0) {
    answer = `${NO_POWER_CUTS} by ${name} in this snapshot.`;
  } else {
    const cuts = incidents.length === 1 ? "1 power cut is" : `${formatGrouped(incidents.length, 0)} power cuts are`;
    const customers =
      counts.total == null
        ? "customer counts are not published"
        : `${formatGrouped(counts.total, 0)} ${counts.total === 1 ? "customer" : "customers"} off supply${counts.partial ? ", where a count is published" : ""}`;
    answer = `${cuts} reported by ${name}, ${customers}. ${formatGrouped(unplanned, 0)} unplanned, ${formatGrouped(planned, 0)} planned.`;
  }
  return {
    operator,
    name,
    reporting,
    sourceStatus: report.status,
    freshness: freshness.state,
    asOf: freshness.asOf,
    asOfDateTime: freshness.asOfDateTime,
    freshnessDetail: freshness.detail,
    answer,
    incidents: incidents.length,
    customersOff: counts.total,
    customersShown: counts.total == null ? null : customersShown,
    customersPartial: counts.partial,
    unplanned,
    planned,
    unplannedPercent: percents[0] ?? 0,
    plannedPercent: percents[1] ?? 0,
    rows,
    list: sortIncidents(incidents).map((incident) => ({
      ...incident,
      operatorLabel: name,
      areaLabel: areaName(incident.area),
      startedLabel: startedLabel(incident.startedAt, now),
      restorationLabel: restorationLabel(incident.estimatedRestorationAt),
    })),
    ofgem: ofgem && page ? ofgem.rows.filter((row) => page.ofgemLabels.includes(row.label)) : [],
  };
}

export function operatorSumsReconcile(model: OperatorPageModel): boolean {
  if (model.unplanned + model.planned !== model.incidents) {
    return false;
  }
  if (model.rows.reduce((sum, row) => sum + row.incidents, 0) !== model.incidents) {
    return false;
  }
  if (model.rows.reduce((sum, row) => sum + row.unplanned, 0) !== model.unplanned) {
    return false;
  }
  if (model.rows.reduce((sum, row) => sum + row.planned, 0) !== model.planned) {
    return false;
  }
  if (model.customersShown != null) {
    const shown = model.rows.reduce((sum, row) => sum + (row.customersShown ?? 0), 0);
    if (shown !== model.customersShown) {
      return false;
    }
  }
  return true;
}
