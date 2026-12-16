import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseNdjson } from "@/lib/catalogue/load";
import { isPipelineTecBattery } from "@/lib/projects/battery-match";
import { inGreatBritain } from "@/lib/projects/repd-place";
import { projectIdForMembers } from "@/lib/projects/ids";
import {
  CHANGE_EVENTS_FILE,
  changeEventsFileSchema,
  energyProjectSchema,
  MERGES_FILE,
  PROJECTS_FILE,
  projectMergesSchema,
  type EnergyProject,
} from "@/lib/projects/schema";
import {
  PROJECT_SITES_FILE,
  PROJECT_SITES_MANIFEST,
  normaliseProjectSite,
  projectSiteSchema,
  projectSitesManifestSchema,
  siteStats,
  type ProjectSite,
} from "@/lib/projects/sites";
import { deriveDisplayStage } from "@/lib/projects/status";
import { pairKey } from "@/lib/projects/merge";

const MW_MAX = 5_000;

export function checkProjectFiles(dir: string, options: { required: boolean }): string[] {
  const projectsPath = join(dir, PROJECTS_FILE);
  const mergesPath = join(dir, MERGES_FILE);
  const changesPath = join(dir, CHANGE_EVENTS_FILE);
  if (!existsSync(projectsPath) || !existsSync(mergesPath) || !existsSync(changesPath)) {
    return options.required ? [`missing ${PROJECTS_FILE}, ${MERGES_FILE}, or ${CHANGE_EVENTS_FILE}`] : [];
  }
  const errors: string[] = [];
  let text = "";
  try {
    text = readFileSync(projectsPath, "utf8");
  } catch {
    return [`missing ${PROJECTS_FILE}`];
  }
  if (text.includes("cancelled")) {
    errors.push(`${PROJECTS_FILE}: a disappearance must be not_in_release`);
  }
  const parsed = parseNdjson(text, PROJECTS_FILE);
  if (!parsed.ok) {
    return parsed.errors;
  }
  const ids = new Set<string>();
  const projects: EnergyProject[] = [];
  for (const value of parsed.data) {
    const record = energyProjectSchema.safeParse(value);
    if (!record.success) {
      errors.push(
        `${PROJECTS_FILE}: ${record.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ")}`,
      );
      continue;
    }
    const row = record.data;
    if (ids.has(row.project_id)) {
      errors.push(`${PROJECTS_FILE}: duplicate ${row.project_id}`);
    }
    ids.add(row.project_id);
    const expectedId = projectIdForMembers(row.members);
    if (row.project_id !== expectedId) {
      errors.push(`${PROJECTS_FILE}: ${row.project_id} id is not ${expectedId}`);
    }
    const stage = deriveDisplayStage(row);
    if (row.display_stage !== stage) {
      errors.push(`${PROJECTS_FILE}: ${row.project_id} display stage is not ${stage}`);
    }
    if (row.planning_status === "unknown" && row.display_stage === "planning_refused") {
      errors.push(`${PROJECTS_FILE}: ${row.project_id} treats unknown planning as refused`);
    }
    for (const field of ["power_mw", "connection_capacity_mw"] as const) {
      const mw = row[field];
      if (mw !== null && (mw < 0 || mw > MW_MAX)) {
        errors.push(`${PROJECTS_FILE}: ${row.project_id} ${field} is outside 0..${MW_MAX}`);
      }
    }
    if (row.storage_energy_mwh !== null && row.storage_energy_mwh < 0) {
      errors.push(`${PROJECTS_FILE}: ${row.project_id} storage energy is negative`);
    }
    const sources = row.members.map((member) => member.source_id);
    if (new Set(sources).size !== sources.length) {
      errors.push(`${PROJECTS_FILE}: ${row.project_id} repeats a source`);
    }
    projects.push(row);
  }
  errors.push(...checkProjectSites(dir, projects));

  let mergesText = "";
  try {
    mergesText = readFileSync(mergesPath, "utf8");
  } catch {
    return [...errors, `missing ${MERGES_FILE}`];
  }
  const merges = projectMergesSchema.safeParse(JSON.parse(mergesText));
  if (!merges.success) {
    errors.push(`${MERGES_FILE}: ${merges.error.issues.map((issue) => issue.message).join("; ")}`);
  } else {
    const linked = new Set(merges.data.links.map((link) => pairKey(link.repd_ref, link.tec_project_id)));
    for (const unlink of merges.data.unlinks) {
      if (linked.has(pairKey(unlink.repd_ref, unlink.tec_project_id))) {
        errors.push(`${MERGES_FILE}: ${unlink.repd_ref} is both linked and unlinked`);
      }
    }
  }

  let changesText = "";
  try {
    changesText = readFileSync(changesPath, "utf8");
  } catch {
    return [...errors, `missing ${CHANGE_EVENTS_FILE}`];
  }
  if (changesText.toLowerCase().includes("cancelled")) {
    errors.push(`${CHANGE_EVENTS_FILE}: a disappearance must be not_in_release`);
  }
  const changes = changeEventsFileSchema.safeParse(JSON.parse(changesText));
  if (!changes.success) {
    errors.push(`${CHANGE_EVENTS_FILE}: ${changes.error.issues.map((issue) => issue.message).join("; ")}`);
  } else {
    for (const event of changes.data.events) {
      switch (event.comparison) {
        case "field":
        case "not_in_release":
        case "correction":
          break;
        default: {
          const comparison: never = event.comparison;
          errors.push(`${CHANGE_EVENTS_FILE}: ${event.entity} comparison is not a known method (${String(comparison)})`);
          break;
        }
      }
      if (event.old_release_id.length === 0 || event.new_release_id.length === 0) {
        errors.push(`${CHANGE_EVENTS_FILE}: ${event.entity} is missing a release id`);
      }
      if (event.old === "cancelled" || event.new === "cancelled") {
        errors.push(`${CHANGE_EVENTS_FILE}: ${event.entity} uses cancelled`);
      }
    }
  }
  return errors;
}

function checkProjectSites(dir: string, projects: readonly EnergyProject[]): string[] {
  const sitesPath = join(dir, PROJECT_SITES_FILE);
  const manifestPath = join(dir, PROJECT_SITES_MANIFEST);
  if (!existsSync(sitesPath) || !existsSync(manifestPath)) {
    return projects.length > 0 ? [`missing ${PROJECT_SITES_FILE} or ${PROJECT_SITES_MANIFEST}`] : [];
  }
  const errors: string[] = [];
  const sites: ProjectSite[] = [];
  const seen = new Set<string>();
  const matchedRefs = new Set<string>();
  for (const line of readFileSync(sitesPath, "utf8").split("\n")) {
    if (line.trim().length === 0) {
      continue;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      errors.push(`${PROJECT_SITES_FILE}: a line is not JSON`);
      continue;
    }
    const record = projectSiteSchema.safeParse(parsed);
    if (!record.success) {
      errors.push(`${PROJECT_SITES_FILE}: ${record.error.issues.map((issue) => issue.message).join("; ")}`);
      continue;
    }
    const site = normaliseProjectSite(record.data);
    if (seen.has(site.project_id)) {
      errors.push(`${PROJECT_SITES_FILE}: duplicate ${site.project_id}`);
    }
    seen.add(site.project_id);
    const hasLatitude = site.latitude !== null;
    const hasLongitude = site.longitude !== null;
    if (hasLatitude !== hasLongitude) {
      errors.push(`${PROJECT_SITES_FILE}: ${site.project_id} has only one coordinate`);
    }
    if (site.latitude !== null && site.longitude !== null && !inGreatBritain(site.latitude, site.longitude)) {
      errors.push(`${PROJECT_SITES_FILE}: ${site.project_id} is outside Great Britain`);
    }
    const matched = site.matched_repd_ref !== null;
    if (matched !== (site.match_method !== null)) {
      errors.push(`${PROJECT_SITES_FILE}: ${site.project_id} match is incomplete`);
    }
    if (!matched && (site.matched_region !== null || site.matched_country !== null)) {
      errors.push(`${PROJECT_SITES_FILE}: ${site.project_id} has a matched place without a REPD ref`);
    }
    if (site.matched_repd_ref) {
      if (matchedRefs.has(site.matched_repd_ref)) {
        errors.push(`${PROJECT_SITES_FILE}: ${site.matched_repd_ref} is matched twice`);
      }
      matchedRefs.add(site.matched_repd_ref);
    }
    sites.push(site);
  }
  const byId = new Map(projects.map((project) => [project.project_id, project]));
  const repdByRef = new Map<string, EnergyProject>();
  for (const project of projects) {
    for (const member of project.members) {
      if (member.source_id === "desnz-repd") {
        repdByRef.set(member.external_ref, project);
      }
    }
  }
  for (const site of sites) {
    const project = byId.get(site.project_id);
    if (!project) {
      errors.push(`${PROJECT_SITES_FILE}: ${site.project_id} is not in the register`);
      continue;
    }
    if (!site.matched_repd_ref) {
      continue;
    }
    if (!isPipelineTecBattery(project)) {
      errors.push(`${PROJECT_SITES_FILE}: ${site.project_id} is not a TEC-only pipeline battery`);
    }
    const repd = repdByRef.get(site.matched_repd_ref);
    if (!repd) {
      errors.push(`${PROJECT_SITES_FILE}: ${site.matched_repd_ref} is not a REPD project`);
      continue;
    }
    if (repd.technology !== "battery" || repd.members.some((member) => member.source_id === "neso-open-data")) {
      errors.push(`${PROJECT_SITES_FILE}: ${site.matched_repd_ref} is not an unmerged REPD battery`);
    }
  }
  let manifest: ReturnType<typeof projectSitesManifestSchema.safeParse>;
  try {
    manifest = projectSitesManifestSchema.safeParse(JSON.parse(readFileSync(manifestPath, "utf8")));
  } catch {
    return [...errors, `missing ${PROJECT_SITES_MANIFEST}`];
  }
  if (!manifest.success) {
    errors.push(`${PROJECT_SITES_MANIFEST}: ${manifest.error.issues.map((issue) => issue.message).join("; ")}`);
    return errors;
  }
  const stats = siteStats(projects, sites);
  const expected = manifest.data;
  if (
    expected.projects !== stats.projects ||
    expected.with_county !== stats.with_county ||
    expected.with_coordinates !== stats.with_coordinates ||
    expected.with_milestone !== stats.with_milestone ||
    expected.pipeline_batteries !== stats.pipeline_batteries ||
    expected.pipeline_batteries_matched !== stats.pipeline_batteries_matched
  ) {
    errors.push(`${PROJECT_SITES_MANIFEST} does not match ${PROJECT_SITES_FILE}`);
  }
  return errors;
}
