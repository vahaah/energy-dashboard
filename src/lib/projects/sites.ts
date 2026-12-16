import { readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { CATALOGUE_SCHEMA_VERSION } from "@/lib/catalogue/schema";
import { isPipelineTecBattery, matchPipelineBatteries, type BatteryMatch } from "@/lib/projects/battery-match";
import type { RepdPlace } from "@/lib/projects/repd-place";
import { REPD_PROJECT_RELEASE_ID, type EnergyProject } from "@/lib/projects/schema";

export const PROJECT_SITES_FILE = "project_sites.ndjson";
export const PROJECT_SITES_MANIFEST = "project_sites.json";

const REPD_DOWNLOAD_URL =
  "https://assets.publishing.service.gov.uk/media/6a6cbdc00c36759b5ccaa305/REPD_Publication_Q2_2026.csv";

const id = z.string().regex(/^epj_[a-f0-9]{16}$/);
const text = z.string().refine((value) => value.trim().length > 0, "required");
const day = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "expected a real date");

export const projectSiteSchema = z
  .object({
    project_id: id,
    county: text.optional(),
    local_planning_authority: text.optional(),
    latitude: z.number().finite().optional(),
    longitude: z.number().finite().optional(),
    application_submitted: day.optional(),
    permission_granted: day.optional(),
    construction_started: day.optional(),
    operational_on: day.optional(),
    record_updated: day.optional(),
    matched_repd_ref: text.optional(),
    matched_region: text.optional(),
    matched_country: z.enum(["England", "Scotland", "Wales"]).optional(),
    match_method: z.enum(["unique_name", "unique_prefix"]).optional(),
  })
  .strict();

export const projectSitesManifestSchema = z
  .object({
    catalogue_schema_version: z.literal(CATALOGUE_SCHEMA_VERSION),
    source_release_id: z.literal(REPD_PROJECT_RELEASE_ID),
    download_url: z.literal(REPD_DOWNLOAD_URL),
    extract_sha256: z.string().regex(/^sha256:[a-f0-9]{64}$/),
    bytes: z.number().int().positive(),
    projects: z.number().int().nonnegative(),
    with_county: z.number().int().nonnegative(),
    with_coordinates: z.number().int().nonnegative(),
    with_milestone: z.number().int().nonnegative(),
    pipeline_batteries: z.number().int().nonnegative(),
    pipeline_batteries_matched: z.number().int().nonnegative(),
  })
  .strict();

export type ProjectSiteRecord = z.infer<typeof projectSiteSchema>;
export type ProjectSitesManifest = z.infer<typeof projectSitesManifestSchema>;

export type ProjectSite = {
  project_id: string;
  county: string | null;
  local_planning_authority: string | null;
  latitude: number | null;
  longitude: number | null;
  application_submitted: string | null;
  permission_granted: string | null;
  construction_started: string | null;
  operational_on: string | null;
  record_updated: string | null;
  matched_repd_ref: string | null;
  matched_region: string | null;
  matched_country: "England" | "Scotland" | "Wales" | null;
  match_method: "unique_name" | "unique_prefix" | null;
};

export type ProjectSiteStats = {
  projects: number;
  with_county: number;
  with_coordinates: number;
  with_milestone: number;
  pipeline_batteries: number;
  pipeline_batteries_matched: number;
};

const SITE_FIELDS = [
  "county",
  "local_planning_authority",
  "latitude",
  "longitude",
  "application_submitted",
  "permission_granted",
  "construction_started",
  "operational_on",
  "record_updated",
  "matched_repd_ref",
  "matched_region",
  "matched_country",
  "match_method",
] as const;

export function normaliseProjectSite(record: ProjectSiteRecord): ProjectSite {
  return {
    project_id: record.project_id,
    county: record.county ?? null,
    local_planning_authority: record.local_planning_authority ?? null,
    latitude: record.latitude ?? null,
    longitude: record.longitude ?? null,
    application_submitted: record.application_submitted ?? null,
    permission_granted: record.permission_granted ?? null,
    construction_started: record.construction_started ?? null,
    operational_on: record.operational_on ?? null,
    record_updated: record.record_updated ?? null,
    matched_repd_ref: record.matched_repd_ref ?? null,
    matched_region: record.matched_region ?? null,
    matched_country: record.matched_country ?? null,
    match_method: record.match_method ?? null,
  };
}

export function serialiseProjectSite(site: ProjectSite): string {
  const payload: Record<string, string | number> = { project_id: site.project_id };
  for (const field of SITE_FIELDS) {
    const value = site[field];
    if (value !== null) {
      payload[field] = value;
    }
  }
  return JSON.stringify(payload);
}

function repdMember(project: EnergyProject): string | null {
  return project.members.find((member) => member.source_id === "desnz-repd")?.external_ref ?? null;
}

function fromPlace(projectId: string, place: RepdPlace | undefined): ProjectSite {
  return {
    project_id: projectId,
    county: place?.county ?? null,
    local_planning_authority: place?.localPlanningAuthority ?? null,
    latitude: place?.latitude ?? null,
    longitude: place?.longitude ?? null,
    application_submitted: place?.applicationSubmitted ?? null,
    permission_granted: place?.permissionGranted ?? null,
    construction_started: place?.constructionStarted ?? null,
    operational_on: place?.operationalOn ?? null,
    record_updated: place?.recordUpdated ?? null,
    matched_repd_ref: null,
    matched_region: null,
    matched_country: null,
    match_method: null,
  };
}

function hasFact(site: ProjectSite): boolean {
  return SITE_FIELDS.some((field) => site[field] !== null);
}

export function siteStats(projects: readonly EnergyProject[], sites: readonly ProjectSite[]): ProjectSiteStats {
  const matched = new Set(sites.filter((site) => site.matched_repd_ref).map((site) => site.project_id));
  let pipeline = 0;
  let pipelineMatched = 0;
  for (const project of projects) {
    if (!isPipelineTecBattery(project)) {
      continue;
    }
    pipeline += 1;
    if (matched.has(project.project_id)) {
      pipelineMatched += 1;
    }
  }
  return {
    projects: sites.length,
    with_county: sites.filter((site) => site.county !== null).length,
    with_coordinates: sites.filter((site) => site.latitude !== null && site.longitude !== null).length,
    with_milestone: sites.filter(
      (site) =>
        site.application_submitted !== null ||
        site.permission_granted !== null ||
        site.construction_started !== null ||
        site.operational_on !== null,
    ).length,
    pipeline_batteries: pipeline,
    pipeline_batteries_matched: pipelineMatched,
  };
}

export function buildProjectSites(
  projects: readonly EnergyProject[],
  places: ReadonlyMap<string, RepdPlace>,
): { sites: ProjectSite[]; matches: BatteryMatch[] } {
  const matches = matchPipelineBatteries(projects);
  const matchByTec = new Map(matches.map((match) => [match.tecProjectId, match]));
  const byId = new Map(projects.map((project) => [project.project_id, project]));
  const sites: ProjectSite[] = [];
  for (const project of projects) {
    const ref = repdMember(project);
    const match = matchByTec.get(project.project_id);
    if (ref && match) {
      throw new Error(`${project.project_id} is both a REPD member and a TEC match`);
    }
    let site = fromPlace(project.project_id, ref ? places.get(ref) : undefined);
    if (match) {
      const place = places.get(match.repdRef);
      const repd = byId.get(match.repdProjectId);
      site = {
        ...fromPlace(project.project_id, place),
        matched_repd_ref: match.repdRef,
        matched_region: repd?.region ?? place?.region ?? null,
        matched_country: repd?.country ?? place?.country ?? null,
        match_method: match.method,
      };
    }
    if (hasFact(site)) {
      sites.push(site);
    }
  }
  sites.sort((left, right) => left.project_id.localeCompare(right.project_id));
  return { sites, matches };
}

export type ProjectSiteCatalogue = {
  sites: ProjectSite[];
  byId: Map<string, ProjectSite>;
  tecByRepdRef: Map<string, string>;
  manifest: ProjectSitesManifest;
};

let cached: ProjectSiteCatalogue | null = null;

export function loadProjectSites(cwd = process.cwd()): ProjectSiteCatalogue {
  if (cached && cwd === process.cwd()) {
    return cached;
  }
  const dir = join(cwd, "data", "catalogue");
  const text = readFileSync(join(dir, PROJECT_SITES_FILE), "utf8");
  const sites: ProjectSite[] = [];
  for (const line of text.split("\n")) {
    if (line.trim().length === 0) {
      continue;
    }
    sites.push(normaliseProjectSite(projectSiteSchema.parse(JSON.parse(line))));
  }
  const manifest = projectSitesManifestSchema.parse(JSON.parse(readFileSync(join(dir, PROJECT_SITES_MANIFEST), "utf8")));
  const tecByRepdRef = new Map<string, string>();
  for (const site of sites) {
    if (site.matched_repd_ref) {
      tecByRepdRef.set(site.matched_repd_ref, site.project_id);
    }
  }
  const catalogue = { sites, byId: new Map(sites.map((site) => [site.project_id, site])), tecByRepdRef, manifest };
  if (cwd === process.cwd()) {
    cached = catalogue;
  }
  return catalogue;
}

export function resetProjectSitesForTests(): void {
  cached = null;
}

export function listedRegion(project: EnergyProject, site: ProjectSite | undefined): string | null {
  return project.region ?? site?.matched_region ?? null;
}
