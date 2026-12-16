import type { EnergyProject } from "@/lib/projects/schema";
import type { DisplayStage } from "@/lib/projects/status";

export const BATTERY_MATCH_METHODS = ["unique_name", "unique_prefix"] as const;
export type BatteryMatchMethod = (typeof BATTERY_MATCH_METHODS)[number];

export type BatteryMatch = {
  tecProjectId: string;
  repdProjectId: string;
  repdRef: string;
  method: BatteryMatchMethod;
};

/**
 * Boilerplate that is not a place. "farm" is included so "Lodge Farm" does not
 * sit inside "Bulls Lodge Farm". Phase numbers stay, so Llanwern 2 and 3 do not collapse.
 */
function siteCore(name: string): string {
  return name
    .replace(/\([^)]*\)/g, " ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/\b\d+(?:\.\d+)?\s*mw\b/g, " ")
    .replace(
      /\b(ltd|limited|plc|llp|wind farm|windfarm|solar farm|solar park|bess|battery storage|energy storage system|energy storage|battery|storage|energy park|solar|pv|and|farm|connection|facility|facilities|system|systems|project|substation)\b/g,
      " ",
    )
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function projectSiteCore(name: string): string {
  return siteCore(name);
}

function isPipelineStage(stage: DisplayStage): boolean {
  switch (stage) {
    case "in_planning":
    case "consented":
    case "under_construction":
      return true;
    case "unknown":
    case "proposed":
    case "planning_refused":
    case "withdrawn":
    case "abandoned":
    case "expired":
    case "operational":
    case "closed":
      return false;
    default: {
      const neverStage: never = stage;
      return neverStage;
    }
  }
}

export function isPipelineTecBattery(project: EnergyProject): boolean {
  if (project.technology !== "battery" || !isPipelineStage(project.display_stage)) {
    return false;
  }
  return project.members.length === 1 && project.members[0]?.source_id === "neso-open-data";
}

function isUnmergedRepdBattery(project: EnergyProject): boolean {
  if (project.technology !== "battery") {
    return false;
  }
  const sources = new Set(project.members.map((member) => member.source_id));
  return sources.has("desnz-repd") && !sources.has("neso-open-data");
}

function repdRef(project: EnergyProject): string | null {
  return project.members.find((member) => member.source_id === "desnz-repd")?.external_ref ?? null;
}

function megawatts(project: EnergyProject, side: "tec" | "repd"): number | null {
  const primary = side === "tec" ? project.connection_capacity_mw : project.power_mw;
  const secondary = side === "tec" ? project.power_mw : project.connection_capacity_mw;
  const value = primary ?? secondary;
  if (value === null || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return value;
}

/** Both figures published and within 1 MW or 5%, whichever is larger. A missing figure does not agree. */
function capacityAgrees(left: number | null, right: number | null): boolean {
  if (left === null || right === null) {
    return false;
  }
  return Math.abs(left - right) <= Math.max(1, 0.05 * Math.max(left, right));
}

/** Tighter bar for a name that is only a prefix. Both figures are required. */
function capacityClose(left: number | null, right: number | null): boolean {
  if (left === null || right === null) {
    return false;
  }
  return Math.abs(left - right) <= Math.max(0.5, 0.01 * Math.max(left, right));
}

const DIRECTION = new Set(["north", "south", "east", "west", "northern", "southern", "eastern", "western", "tertiary"]);

function namesWindApart(left: string, right: string): boolean {
  const wind = /\bwind ?farms?\b/i;
  return wind.test(left) !== wind.test(right);
}

function extraTokens(shorter: string, longer: string): string[] {
  if (!longer.startsWith(`${shorter} `)) {
    return [];
  }
  return longer.slice(shorter.length).trim().split(" ").filter((token) => token.length > 0);
}

function wordPrefix(shorter: string, longer: string): boolean {
  return longer.startsWith(`${shorter} `);
}

function prefixEligible(tec: Indexed, repd: Indexed): boolean {
  const prefixed = wordPrefix(tec.core, repd.core) || wordPrefix(repd.core, tec.core);
  if (!prefixed || !capacityClose(tec.mw, repd.mw)) {
    return false;
  }
  const shorter = tec.core.length <= repd.core.length ? tec.core : repd.core;
  const longer = shorter === tec.core ? repd.core : tec.core;
  return !extraTokens(shorter, longer).some((token) => DIRECTION.has(token));
}

type Indexed = {
  project: EnergyProject;
  core: string;
  ref: string | null;
  mw: number | null;
};

function uniqueCores(rows: readonly Indexed[]): Map<string, Indexed> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (row.core.length < 10) {
      continue;
    }
    counts.set(row.core, (counts.get(row.core) ?? 0) + 1);
  }
  const unique = new Map<string, Indexed>();
  for (const row of rows) {
    if (counts.get(row.core) === 1) {
      unique.set(row.core, row);
    }
  }
  return unique;
}

/**
 * Link a TEC-only pipeline battery to one unmerged REPD battery.
 * Exact unique cores of at least 10 characters match when published capacities
 * agree, or when one side has no capacity. A prefix match needs both capacities,
 * within 0.5 MW or 1%, and exactly one TEC candidate for that REPD record.
 * Anything ambiguous is left unmatched.
 */
export function matchPipelineBatteries(projects: readonly EnergyProject[]): BatteryMatch[] {
  const tecRows: Indexed[] = [];
  const repdRows: Indexed[] = [];
  for (const project of projects) {
    if (isPipelineTecBattery(project)) {
      tecRows.push({ project, core: siteCore(project.name), ref: null, mw: megawatts(project, "tec") });
    } else if (isUnmergedRepdBattery(project)) {
      const ref = repdRef(project);
      if (ref) {
        repdRows.push({ project, core: siteCore(project.name), ref, mw: megawatts(project, "repd") });
      }
    }
  }
  const tecUnique = uniqueCores(tecRows);
  const repdUnique = uniqueCores(repdRows);
  const usedTec = new Set<string>();
  const usedRepd = new Set<string>();
  const matches: BatteryMatch[] = [];

  for (const [core, tec] of tecUnique) {
    const repd = repdUnique.get(core);
    if (!repd?.ref) {
      continue;
    }
    const bothPublished = tec.mw !== null && repd.mw !== null;
    if (bothPublished && !capacityAgrees(tec.mw, repd.mw)) {
      continue;
    }
    if (!bothPublished && namesWindApart(tec.project.name, repd.project.name)) {
      continue;
    }
    usedTec.add(tec.project.project_id);
    usedRepd.add(repd.ref);
    matches.push({
      tecProjectId: tec.project.project_id,
      repdProjectId: repd.project.project_id,
      repdRef: repd.ref,
      method: "unique_name",
    });
  }

  const repdList = [...repdUnique.values()].filter((row) => row.ref && !usedRepd.has(row.ref));
  const prefixPairs: { tec: Indexed; repd: Indexed }[] = [];
  for (const tec of tecUnique.values()) {
    if (usedTec.has(tec.project.project_id)) {
      continue;
    }
    for (const repd of repdList) {
      if (!repd.ref || !prefixEligible(tec, repd)) {
        continue;
      }
      prefixPairs.push({ tec, repd });
    }
  }
  const tecCount = new Map<string, number>();
  const repdCount = new Map<string, number>();
  for (const pair of prefixPairs) {
    const tecId = pair.tec.project.project_id;
    const ref = pair.repd.ref ?? "";
    tecCount.set(tecId, (tecCount.get(tecId) ?? 0) + 1);
    repdCount.set(ref, (repdCount.get(ref) ?? 0) + 1);
  }
  for (const pair of prefixPairs) {
    const ref = pair.repd.ref;
    if (!ref || tecCount.get(pair.tec.project.project_id) !== 1 || repdCount.get(ref) !== 1) {
      continue;
    }
    matches.push({
      tecProjectId: pair.tec.project.project_id,
      repdProjectId: pair.repd.project.project_id,
      repdRef: ref,
      method: "unique_prefix",
    });
  }

  matches.sort((left, right) => left.tecProjectId.localeCompare(right.tecProjectId));
  return matches;
}
