import { distanceMetres } from "@/lib/catalogue/assets/osgb";
import { formatDisplay, roundDisplay } from "@/lib/display-rounding";
import { NESO_OPEN_DATA_ATTRIBUTION, NESO_OPEN_DATA_LICENCE_URL, NESO_TEC_REGISTER_URL, OGL_V3_ATTRIBUTION, OGL_V3_LICENCE_URL } from "@/lib/attribution";
import { formatProjectDate } from "@/lib/projects/dates";
import { projectPath } from "@/lib/projects/href";
import { NO_DATE_PUBLISHED, PROJECTS_PATH, displayProjectName } from "@/lib/projects/copy";
import { buildProjectProfile, projectPlace, type ProjectProfile } from "@/lib/projects/page-model";
import type { ChangeEvent, EnergyProject } from "@/lib/projects/schema";
import { listedRegion, type ProjectSite, type ProjectSiteCatalogue } from "@/lib/projects/sites";
import { displayStageLabel } from "@/lib/projects/status";
import { technologyLabel, type ProjectTechnology } from "@/lib/projects/technology";
import { MW_QUANTUM } from "@/lib/projects/totals";
import { projectRegionPhrase } from "@/lib/seo/project-meta";

const REPD_EDITION_DAY = "2026-08-03";
const TEC_EDITION_DAY = "2026-10-13";
const REPD_PUBLICATION_URL = "https://www.gov.uk/government/publications/renewable-energy-planning-database-quarterly-extract";
const NEARBY_LIMIT = 6;
const NEARBY_METRES = 80_000;
const SAME_SITE_METRES = 200;

export type ProjectMilestone = {
  label: string;
  iso: string;
  display: string;
};

export type NearbyProject = {
  id: string;
  href: string;
  name: string;
  technology: string;
  technologyId: ProjectTechnology;
  power: string;
  status: string;
  distance: string;
  metres: number;
  latitude: number;
  longitude: number;
};

export type ProjectLink = {
  href: string;
  label: string;
  detail: string;
};

export type ProjectFaq = {
  question: string;
  answer: string;
};

export type ProjectDetail = {
  profile: ProjectProfile;
  summary: string;
  reviewed: string;
  reviewedIso: string;
  milestones: ProjectMilestone[];
  county: string | null;
  authority: string | null;
  coordinates: string | null;
  latitude: number | null;
  longitude: number | null;
  placeLabel: string;
  nearby: NearbyProject[];
  faqs: ProjectFaq[];
  next: ProjectLink[];
  licence: string;
  mapAlt: string;
  repdSourced: boolean;
  tecSourced: boolean;
};

type DetailInput = {
  project: EnergyProject;
  events: readonly ChangeEvent[];
  site: ProjectSite | undefined;
  projects: readonly EnergyProject[];
  sites: ProjectSiteCatalogue;
};

function publishedMw(value: number | null): string | null {
  if (value === null || !Number.isFinite(value) || value < 0) {
    return null;
  }
  return `${formatDisplay(roundDisplay(value, MW_QUANTUM), MW_QUANTUM)} MW`;
}

function proseTechnology(label: string): string {
  if (label === "Solar PV") {
    return "solar PV";
  }
  if (label === label.toUpperCase()) {
    return label;
  }
  return `${label.charAt(0).toLowerCase()}${label.slice(1)}`;
}

function article(phrase: string): "a" | "an" {
  const word = phrase.trim().split(/\s+/)[0] ?? "";
  const number = /^(\d+)/.exec(word);
  if (number?.[1]) {
    const head = Number(number[1]);
    if (head === 8 || head === 11 || head === 18 || (head >= 80 && head <= 89) || (head >= 800 && head <= 899)) {
      return "an";
    }
    return "a";
  }
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

function coordinateLabel(latitude: number, longitude: number): string {
  const latitudeText = Math.abs(latitude).toFixed(5);
  const longitudeText = Math.abs(longitude).toFixed(5);
  return `${latitudeText}° ${latitude >= 0 ? "N" : "S"}, ${longitudeText}° ${longitude >= 0 ? "E" : "W"}`;
}

function distanceLabel(metres: number): string {
  const kilometres = metres / 1000;
  if (kilometres < 0.1) {
    return "under 0.1 km";
  }
  const text = new Intl.NumberFormat("en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(kilometres);
  return `${text} km`;
}

function placeSentence(county: string | null, region: string | null, country: string | null): string | null {
  const regionPhrase = region && region.toLowerCase() !== county?.toLowerCase() ? projectRegionPhrase(region) : null;
  if (county && regionPhrase) {
    return `in ${county}, ${regionPhrase}`;
  }
  if (county) {
    return `in ${county}`;
  }
  if (regionPhrase) {
    return `in ${regionPhrase}`;
  }
  if (country) {
    return `in ${country}`;
  }
  return null;
}

function placeLabel(county: string | null, region: string | null, country: string | null): string {
  const parts: string[] = [];
  if (county) {
    parts.push(county);
  }
  if (region && region.toLowerCase() !== county?.toLowerCase()) {
    parts.push(region);
  }
  if (country && country.toLowerCase() !== region?.toLowerCase() && country.toLowerCase() !== county?.toLowerCase()) {
    parts.push(country);
  }
  if (parts.length > 0) {
    return parts.join(", ");
  }
  return projectPlace(country, region);
}

function milestonesOf(site: ProjectSite | undefined): ProjectMilestone[] {
  if (!site) {
    return [];
  }
  const rows: Array<{ label: string; iso: string | null }> = [
    { label: "Application submitted", iso: site.application_submitted },
    { label: "Permission granted", iso: site.permission_granted },
    { label: "Construction started", iso: site.construction_started },
    { label: "Operational", iso: site.operational_on },
  ];
  return rows
    .filter((row): row is { label: string; iso: string } => row.iso !== null)
    .map((row) => ({ label: row.label, iso: row.iso, display: formatProjectDate(row.iso, NO_DATE_PUBLISHED) }));
}

function usesRepd(project: EnergyProject, site: ProjectSite | undefined): boolean {
  return project.members.some((member) => member.source_id === "desnz-repd") || site?.matched_repd_ref != null;
}

function usesTec(project: EnergyProject): boolean {
  return project.members.some((member) => member.source_id === "neso-open-data");
}

function summaryOf(input: {
  name: string;
  technology: string;
  stage: string;
  power: string | null;
  connection: string | null;
  place: string | null;
  authority: string | null;
  planning: string;
  milestones: ProjectMilestone[];
  matchedRef: string | null;
  matchMethod: ProjectSite["match_method"];
  tecOnly: boolean;
}): string {
  const sized = input.power ? `${input.power} ${input.technology}` : input.technology;
  const where = input.place ? ` ${input.place}` : "";
  const sentences = [`${input.name} is ${article(sized)} ${sized} project${where}.`];
  if (input.stage !== "Unknown") {
    sentences.push(`The published stage is ${input.stage.toLowerCase()}.`);
  }
  const granted = input.milestones.find((row) => row.label === "Permission granted");
  const submitted = input.milestones.find((row) => row.label === "Application submitted");
  const construction = input.milestones.find((row) => row.label === "Construction started");
  const operational = input.milestones.find((row) => row.label === "Operational");
  if (granted) {
    sentences.push(`Planning permission was granted on ${granted.display}.`);
  } else if (submitted) {
    sentences.push(`The planning application was submitted on ${submitted.display}.`);
  } else if (input.planning !== "Unknown") {
    sentences.push(`Planning status is ${input.planning.toLowerCase()}.`);
  }
  if (construction) {
    sentences.push(`Construction started on ${construction.display}.`);
  }
  if (operational) {
    sentences.push(`REPD records it as operational on ${operational.display}.`);
  }
  if (input.authority) {
    sentences.push(`The local planning authority is ${input.authority}.`);
  }
  if (input.connection) {
    sentences.push(`Connection capacity is ${input.connection}.`);
  }
  if (input.matchedRef && input.matchMethod === "unique_name") {
    sentences.push(
      `The place is taken from REPD reference ${input.matchedRef}. That name is unique on both registers.`,
    );
  } else if (input.matchedRef && input.matchMethod === "unique_prefix") {
    sentences.push(
      `The place is taken from REPD reference ${input.matchedRef}. The name and capacity match one REPD battery record.`,
    );
  } else if (input.tecOnly) {
    sentences.push("The NESO TEC register does not publish a county or a grid reference for this record.");
  }
  return sentences.join(" ");
}

function reviewedLine(project: EnergyProject, site: ProjectSite | undefined): { text: string; iso: string } {
  if (site?.record_updated) {
    return {
      iso: site.record_updated,
      text: `Last reviewed ${formatProjectDate(site.record_updated, NO_DATE_PUBLISHED)}. That is the date REPD last updated this record.`,
    };
  }
  if (usesRepd(project, site)) {
    return {
      iso: REPD_EDITION_DAY,
      text: `Last reviewed ${formatProjectDate(REPD_EDITION_DAY, NO_DATE_PUBLISHED)}. That is the DESNZ REPD Q2 2026 publication Grid holds for this record.`,
    };
  }
  return {
    iso: TEC_EDITION_DAY,
    text: `Last reviewed ${formatProjectDate(TEC_EDITION_DAY, NO_DATE_PUBLISHED)}. That is the NESO TEC register publication Grid holds for this record.`,
  };
}

function licenceLine(project: EnergyProject, site: ProjectSite | undefined): string {
  const parts: string[] = [];
  if (usesRepd(project, site)) {
    parts.push(`Geography and milestone dates are from the DESNZ Renewable Energy Planning Database. ${OGL_V3_ATTRIBUTION}`);
  }
  if (usesTec(project)) {
    parts.push(`Connection status is from the NESO TEC register. ${NESO_OPEN_DATA_ATTRIBUTION}.`);
  }
  return parts.join(" ");
}

function faqsOf(input: {
  name: string;
  placeLabel: string;
  coordinates: string | null;
  power: string | null;
  connection: string | null;
  stage: string;
  planning: string;
  milestones: ProjectMilestone[];
  authority: string | null;
}): ProjectFaq[] {
  const faqs: ProjectFaq[] = [];
  if (input.placeLabel !== "Country not published" || input.coordinates || input.authority) {
    const where = [
      input.placeLabel !== "Country not published" ? input.placeLabel : null,
      input.authority ? `local planning authority ${input.authority}` : null,
      input.coordinates,
    ].filter((part): part is string => part !== null);
    if (where.length > 0) {
      faqs.push({
        question: `Where is ${input.name}?`,
        answer: `${input.name} is listed at ${where.join(", ")}.`,
      });
    }
  }
  if (input.power || input.connection) {
    const measures = [
      input.power ? `rated power ${input.power}` : null,
      input.connection ? `connection capacity ${input.connection}` : null,
    ].filter((part): part is string => part !== null);
    faqs.push({
      question: `What capacity is published for ${input.name}?`,
      answer: `${input.name} has ${measures.join(" and ")}.`,
    });
  }
  if (input.stage !== "Unknown") {
    const planning = input.planning !== "Unknown" ? ` Planning status is ${input.planning.toLowerCase()}.` : "";
    faqs.push({
      question: `What stage is ${input.name} at?`,
      answer: `${input.name} is ${input.stage.toLowerCase()}.${planning}`,
    });
  }
  for (const milestone of input.milestones) {
    faqs.push({
      question: milestoneQuestion(input.name, milestone.label),
      answer: `${milestone.label} for ${input.name} is ${milestone.display}.`,
    });
  }
  return faqs;
}

function milestoneQuestion(name: string, label: string): string {
  switch (label) {
    case "Application submitted":
      return `When was the planning application for ${name} submitted?`;
    case "Permission granted":
      return `When was planning permission granted for ${name}?`;
    case "Construction started":
      return `When did construction start at ${name}?`;
    case "Operational":
      return `When did ${name} become operational?`;
    default:
      return `When was ${label.toLowerCase()} for ${name}?`;
  }
}

function repdIndex(projects: readonly EnergyProject[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const project of projects) {
    for (const member of project.members) {
      if (member.source_id === "desnz-repd") {
        index.set(member.external_ref, project.project_id);
      }
    }
  }
  return index;
}

export function nearestProjects(
  project: EnergyProject,
  site: ProjectSite | undefined,
  projects: readonly EnergyProject[],
  sites: ProjectSiteCatalogue,
  repdIds: ReadonlyMap<string, string>,
): NearbyProject[] {
  if (site?.latitude == null || site.longitude == null) {
    return [];
  }
  const skip = new Set<string>([project.project_id]);
  if (site.matched_repd_ref) {
    const repdId = repdIds.get(site.matched_repd_ref);
    if (repdId) {
      skip.add(repdId);
    }
  }
  const ownRef = project.members.find((member) => member.source_id === "desnz-repd")?.external_ref;
  if (ownRef) {
    const tecId = sites.tecByRepdRef.get(ownRef);
    if (tecId) {
      skip.add(tecId);
    }
  }
  const found: NearbyProject[] = [];
  for (const other of projects) {
    if (skip.has(other.project_id)) {
      continue;
    }
    const otherSite = sites.byId.get(other.project_id);
    if (otherSite?.latitude == null || otherSite.longitude == null) {
      continue;
    }
    const metres = distanceMetres(site.latitude, site.longitude, otherSite.latitude, otherSite.longitude);
    if (metres < SAME_SITE_METRES || metres > NEARBY_METRES) {
      continue;
    }
    const power = publishedMw(other.power_mw) ?? publishedMw(other.connection_capacity_mw) ?? "Not published";
    found.push({
      id: other.project_id,
      href: projectPath(other.project_id, other.name),
      name: displayProjectName(other.name),
      technology: technologyLabel(other.technology),
      technologyId: other.technology,
      power,
      status: displayStageLabel(other.display_stage),
      distance: distanceLabel(metres),
      metres,
      latitude: otherSite.latitude,
      longitude: otherSite.longitude,
    });
  }
  found.sort((left, right) => left.metres - right.metres || left.name.localeCompare(right.name, "en"));
  return found.slice(0, NEARBY_LIMIT);
}

function nextLinks(input: {
  project: EnergyProject;
  site: ProjectSite | undefined;
  region: string | null;
  technology: string;
  nearby: NearbyProject[];
  projects: readonly EnergyProject[];
  repdIds: ReadonlyMap<string, string>;
  sites: ProjectSiteCatalogue;
}): ProjectLink[] {
  const links: ProjectLink[] = [];
  if (input.region) {
    const params = new URLSearchParams();
    params.set("region", input.region);
    params.set("technology", input.technology);
    links.push({
      href: `${PROJECTS_PATH}?${params.toString()}`,
      label: `${input.technology} projects in ${input.region}`,
      detail: "The same technology in this region.",
    });
  }
  if (input.site?.matched_repd_ref) {
    const repdId = input.repdIds.get(input.site.matched_repd_ref);
    const repd = repdId ? input.projects.find((row) => row.project_id === repdId) : undefined;
    if (repd) {
      links.push({
        href: projectPath(repd.project_id, repd.name),
        label: `REPD record ${input.site.matched_repd_ref}`,
        detail: "The planning record this TEC entry was matched to.",
      });
    }
  }
  const ownRef = input.project.members.find((member) => member.source_id === "desnz-repd")?.external_ref;
  if (ownRef) {
    const tecId = input.sites.tecByRepdRef.get(ownRef);
    const tec = tecId ? input.projects.find((row) => row.project_id === tecId) : undefined;
    if (tec) {
      links.push({
        href: projectPath(tec.project_id, tec.name),
        label: "Matched TEC register record",
        detail: `${displayProjectName(tec.name)} is the transmission connection entry.`,
      });
    }
  }
  const nearest = input.nearby[0];
  if (nearest) {
    links.push({
      href: nearest.href,
      label: nearest.name,
      detail: `${nearest.distance} away, ${nearest.technology}, ${nearest.power}, ${nearest.status}.`,
    });
  }
  const stage = input.project.display_stage;
  if (stage === "in_planning" || stage === "consented" || stage === "under_construction") {
    links.push({
      href: "/pipeline",
      label: "Renewable pipeline",
      detail: "Consented, under construction and in-planning projects across Great Britain.",
    });
  }
  links.push({
    href: PROJECTS_PATH,
    label: "All projects",
    detail: "Planning, construction and connection status for the full register.",
  });
  links.push({
    href: "/data-sources",
    label: "Sources and licences",
    detail: "Where the registers come from and the licence for each.",
  });
  return links;
}

export function buildProjectDetail({ project, events, site, projects, sites }: DetailInput): ProjectDetail {
  const profile = buildProjectProfile(project, events);
  const region = listedRegion(project, site);
  const country = project.country ?? site?.matched_country ?? null;
  const county = site?.county ?? null;
  const authority = site?.local_planning_authority ?? null;
  const latitude = site?.latitude ?? null;
  const longitude = site?.longitude ?? null;
  const coordinates = latitude !== null && longitude !== null ? coordinateLabel(latitude, longitude) : null;
  const technology = technologyLabel(project.technology);
  const milestones = milestonesOf(site);
  const power = publishedMw(project.power_mw);
  const connection = publishedMw(project.connection_capacity_mw);
  const planning = profile.statuses.find((status) => status.label === "Planning")?.value ?? "Unknown";
  const tecOnly = project.members.length === 1 && project.members[0]?.source_id === "neso-open-data";
  const summary = summaryOf({
    name: profile.name,
    technology: proseTechnology(technology),
    stage: profile.statuses.length > 0 ? displayStageLabel(project.display_stage) : "Unknown",
    power,
    connection,
    place: placeSentence(county, region, country),
    authority,
    planning,
    milestones,
    matchedRef: site?.matched_repd_ref ?? null,
    matchMethod: site?.match_method ?? null,
    tecOnly: tecOnly && !site?.matched_repd_ref,
  });
  const reviewed = reviewedLine(project, site);
  const repdIds = repdIndex(projects);
  const nearby = nearestProjects(project, site, projects, sites, repdIds);
  const place = placeLabel(county, region, country);
  return {
    profile,
    summary,
    reviewed: reviewed.text,
    reviewedIso: reviewed.iso,
    milestones,
    county,
    authority,
    coordinates,
    latitude,
    longitude,
    placeLabel: place,
    nearby,
    faqs: faqsOf({
      name: profile.name,
      placeLabel: place,
      coordinates,
      power,
      connection,
      stage: displayStageLabel(project.display_stage),
      planning,
      milestones,
      authority,
    }),
    next: nextLinks({ project, site, region, technology, nearby, projects, repdIds, sites }),
    licence: licenceLine(project, site),
    mapAlt: coordinates ? `Map of ${profile.name} at ${coordinates}` : `Map of ${profile.name}`,
    repdSourced: usesRepd(project, site),
    tecSourced: usesTec(project),
  };
}

export function projectStructuredData(detail: ProjectDetail, url: string): Record<string, unknown>[] {
  const nodes: Record<string, unknown>[] = [];
  const placeId = `${url}#place`;
  if (detail.latitude !== null && detail.longitude !== null) {
    nodes.push({
      "@type": "Place",
      "@id": placeId,
      name: detail.profile.name,
      address: {
        "@type": "PostalAddress",
        ...(detail.county ? { addressRegion: detail.county } : {}),
        addressCountry: "GB",
      },
      geo: {
        "@type": "GeoCoordinates",
        latitude: detail.latitude,
        longitude: detail.longitude,
      },
    });
  } else if (detail.county || detail.placeLabel !== "Country not published") {
    nodes.push({
      "@type": "Place",
      "@id": placeId,
      name: detail.profile.name,
      address: {
        "@type": "PostalAddress",
        ...(detail.county ? { addressRegion: detail.county } : { addressRegion: detail.placeLabel }),
        addressCountry: "GB",
      },
    });
  }
  const hasRepd = detail.repdSourced;
  const hasTec = detail.tecSourced;
  const licenses = [hasRepd ? OGL_V3_LICENCE_URL : null, hasTec ? NESO_OPEN_DATA_LICENCE_URL : null].filter(
    (value): value is string => value !== null,
  );
  const basedOn = [
    hasRepd
      ? {
          "@type": "Dataset",
          name: "Renewable Energy Planning Database",
          url: REPD_PUBLICATION_URL,
          license: OGL_V3_LICENCE_URL,
          creditText: OGL_V3_ATTRIBUTION,
          creator: { "@type": "Organization", name: "DESNZ", url: "https://www.gov.uk/government/organisations/department-for-energy-security-and-net-zero" },
        }
      : null,
    hasTec
      ? {
          "@type": "Dataset",
          name: "Transmission Entry Capacity register",
          url: NESO_TEC_REGISTER_URL,
          license: NESO_OPEN_DATA_LICENCE_URL,
          creditText: NESO_OPEN_DATA_ATTRIBUTION,
          creator: { "@type": "Organization", name: "NESO", url: "https://www.neso.energy/" },
        }
      : null,
  ].filter((value) => value !== null);
  nodes.push({
    "@type": "Dataset",
    "@id": `${url}#dataset`,
    name: `${detail.profile.name} planning and connection record`,
    description: detail.summary,
    url,
    isAccessibleForFree: true,
    inLanguage: "en-GB",
    license: licenses.length === 1 ? licenses[0] : licenses,
    creator: { "@type": "Organization", name: "Grid", url: "https://grid.vahaah.com" },
    dateModified: `${detail.reviewedIso}T00:00:00.000Z`,
    ...(nodes.some((node) => node["@id"] === placeId) ? { spatialCoverage: { "@id": placeId } } : {}),
    ...(basedOn.length > 0 ? { isBasedOn: basedOn } : {}),
    variableMeasured: [
      detail.profile.power !== "Not published" ? "Rated power (MW)" : null,
      detail.profile.connection !== "Not published" ? "Connection capacity (MW)" : null,
    ].filter((value) => value !== null),
  });
  return nodes;
}
