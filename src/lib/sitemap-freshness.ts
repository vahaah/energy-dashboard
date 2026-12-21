import type { ChangeEvent, EnergyProject } from "@/lib/projects/schema";
import { loadOfgemCiCml } from "@/lib/power-cuts/ofgem";
import { priceCapHistoryDataDate, priceCapPageDataDate } from "@/lib/price-cap-history";

const RELEASE_INSTANT = /(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)$/;

export function instantFromReleaseId(releaseId: string | null): Date | null {
  if (!releaseId) {
    return null;
  }
  const match = RELEASE_INSTANT.exec(releaseId);
  if (!match?.[1]) {
    return null;
  }
  const date = new Date(match[1]);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function dayInstant(day: string | null): Date | null {
  if (!day) {
    return null;
  }
  const date = new Date(`${day}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Last time this project's published status or dataset snapshot changed.
 * Future dates are left out. A missing record falls back to no date.
 */
export function projectRecordLastModified(
  project: EnergyProject,
  events: readonly ChangeEvent[],
  now: Date,
): Date | null {
  const ceiling = now.getTime();
  let latest = Number.NEGATIVE_INFINITY;
  const push = (date: Date | null) => {
    if (!date) {
      return;
    }
    const time = date.getTime();
    if (Number.isFinite(time) && time <= ceiling && time > latest) {
      latest = time;
    }
  };
  push(dayInstant(project.planning_decision_date));
  push(dayInstant(project.construction_evidence_date));
  push(dayInstant(project.commissioning_date));
  push(dayInstant(project.closure_date));
  push(instantFromReleaseId(project.planning_release_id));
  push(instantFromReleaseId(project.construction_release_id));
  push(instantFromReleaseId(project.connection_release_id));
  push(instantFromReleaseId(project.operational_release_id));
  for (const event of events) {
    if (event.entity !== project.project_id) {
      continue;
    }
    push(new Date(event.observed_at));
    push(dayInstant(event.effective_at));
  }
  return Number.isFinite(latest) ? new Date(latest) : null;
}

export function ofgemCiCmlDataDate(): Date | undefined {
  const published = loadOfgemCiCml()?.published;
  return dayInstant(published ?? null) ?? undefined;
}

export function reliabilityDataDate(): Date | undefined {
  return ofgemCiCmlDataDate();
}

export function checkedInPageDataDate(path: string): Date | undefined {
  switch (path) {
    case "/explained/price-cap":
      return priceCapPageDataDate();
    case "/explained/price-cap/history":
      return priceCapHistoryDataDate();
    case "/power-cuts":
    case "/power-cuts/uk-power-networks":
    case "/power-cuts/national-grid-electricity-distribution":
    case "/power-cuts/northern-powergrid":
    case "/power-cuts/reliability":
      return ofgemCiCmlDataDate();
    default:
      return undefined;
  }
}
