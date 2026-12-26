import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { MetadataRoute } from "next";
import { getHeadlineSnapshotsQueryParams } from "@/lib/dashboard-data";
import { latestObservedTimestamp } from "@/lib/health";
import { parseUtcDateTime } from "@/lib/london-time";
import { peekLatestPrices } from "@/lib/og/peek";
import { assetHref } from "@/lib/assets/href";
import { loadAssetCatalogue } from "@/lib/assets/load";
import { loadProjectCatalogue } from "@/lib/projects/load";
import { projectPath } from "@/lib/projects/href";
import { assetDetailIndexable, projectDetailIndexable } from "@/lib/seo/indexable";
import { SITE_URL } from "@/lib/site";
import { loadPowerCutsSnapshot } from "@/lib/power-cuts/reader";
import { contentRevision } from "@/lib/sitemap-content-revision";
import { checkedInPageDataDate, ofgemCiCmlDataDate, projectRecordLastModified } from "@/lib/sitemap-freshness";
import { SITEMAP_PATHS } from "@/lib/sitemap-routes";
import type { CommodityPrice, EnergySnapshot } from "@/lib/types";
import { readBalancingRelease } from "@/lib/balancing/load";
import { peekWarmedPipe } from "@/lib/warm-envelope";
import { latestPublishedAt } from "@/lib/warnings/model";
import { loadWarningsArchive } from "@/lib/warnings/reader";
import type { WarningsArchive } from "@/lib/warnings/schema";

const GRID_LASTMOD_PATHS = new Set(["", "/today", "/data-health"]);
const GAS_LASTMOD_PATHS = new Set(["/prices/gas"]);

/** Google's uncompressed limits. https://www.sitemaps.org/protocol.html */
export const SITEMAP_URL_LIMIT = 50_000;
export const SITEMAP_BYTE_LIMIT = 50 * 1024 * 1024;

export const SITEMAP_XML_CONTENT_TYPE = "application/xml; charset=utf-8";

export type SitemapId = "pages" | "assets" | "projects";

export const SITEMAP_IDS = ["pages", "assets", "projects"] as const satisfies readonly SitemapId[];

export type SitemapStamps = {
  grid?: Date;
  gas?: Date;
  balancing?: Date;
  powerCuts?: Date;
  warnings?: Date;
};

export function generateSitemaps(): { id: SitemapId }[] {
  return SITEMAP_IDS.map((id) => ({ id }));
}

export function sitemapChildPath(id: SitemapId): string {
  return `/sitemap/${id}.xml`;
}

export function sitemapIdFromParam(param: string): SitemapId | null {
  if (!param.endsWith(".xml")) {
    return null;
  }
  const id = param.slice(0, -".xml".length);
  switch (id) {
    case "pages":
    case "assets":
    case "projects":
      return id;
    default:
      return null;
  }
}

export function lastModifiedForPath(path: string, stamps: SitemapStamps): Date | undefined {
  if (GRID_LASTMOD_PATHS.has(path)) {
    return stamps.grid;
  }
  if (GAS_LASTMOD_PATHS.has(path)) {
    return stamps.gas;
  }
  if (path === "/system/balancing") {
    return stamps.balancing;
  }
  if (
    path === "/power-cuts" ||
    path === "/power-cuts/uk-power-networks" ||
    path === "/power-cuts/national-grid-electricity-distribution" ||
    path === "/power-cuts/northern-powergrid"
  ) {
    return stamps.powerCuts;
  }
  if (path === "/system/warnings") {
    return stamps.warnings;
  }
  return undefined;
}

const CONTENT_FRESH_PATHS = new Set([
  "",
  "/today",
  "/power-cuts",
  "/power-cuts/uk-power-networks",
  "/power-cuts/national-grid-electricity-distribution",
  "/power-cuts/northern-powergrid",
]);

function laterDate(left: Date | undefined, right: Date | undefined): Date | undefined {
  if (left && right) {
    return left.getTime() >= right.getTime() ? left : right;
  }
  return left ?? right;
}

/** Live data stamp, then the checked-in dataset date, then the last commit of the page sources. */
export function pageLastModified(path: string, stamps: SitemapStamps): Date | undefined {
  const data = lastModifiedForPath(path, stamps) ?? checkedInPageDataDate(path);
  const content = contentRevision(path);
  if (CONTENT_FRESH_PATHS.has(path)) {
    return laterDate(data, content);
  }
  return data ?? content;
}

export function latestCommodityTimestamp(
  prices: CommodityPrice[] | null | undefined,
): Date | undefined {
  if (!prices || prices.length === 0) {
    return undefined;
  }
  let latest = "";
  for (const row of prices) {
    if (row.date > latest) {
      latest = row.date;
    }
  }
  if (!latest) {
    return undefined;
  }
  const date = parseUtcDateTime(`${latest}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function catalogueLastModified(): { assets: Date; projects: Date } {
  const repd = JSON.parse(readFileSync(resolve("data/catalogue/repd_pipeline.json"), "utf8")) as {
    published_at?: unknown;
  };
  const assets = instantOrEpoch(repd.published_at);
  let projects = assets;
  const lines = readFileSync(resolve("data/catalogue/source_releases.ndjson"), "utf8").split("\n");
  for (const line of lines) {
    if (!line.includes("neso-open-data:tec-register")) {
      continue;
    }
    const row = JSON.parse(line) as { dataset_id?: unknown; published_at?: unknown };
    if (row.dataset_id !== "neso-open-data:tec-register") {
      continue;
    }
    const published = instantOrEpoch(row.published_at);
    if (published > projects) {
      projects = published;
    }
  }
  return { assets, projects };
}

export default async function sitemap(props?: {
  id?: SitemapId | Promise<SitemapId>;
}): Promise<MetadataRoute.Sitemap> {
  const id = props?.id == null ? "pages" : await props.id;
  return sitemapEntries(id);
}

export async function sitemapEntries(id: SitemapId, now = new Date()): Promise<MetadataRoute.Sitemap> {
  switch (id) {
    case "assets":
      return assetEntries(catalogueLastModified().assets);
    case "projects":
      return projectEntries(now);
    case "pages": {
      const [stamps, archive] = await Promise.all([
        sitemapStamps(now).catch(() => ({})),
        loadWarningsArchive(),
      ]);
      const warnings = archive.status === "ready" ? archive.archive : null;
      return [
        ...pageEntries({ ...stamps, warnings: warningStamp(warnings) }),
        ...warningDayEntries(warnings),
      ];
    }
    default: {
      const exhaustive: never = id;
      return exhaustive;
    }
  }
}

export async function sitemapIndexXml(now = new Date()): Promise<string> {
  const listed = await Promise.all(
    SITEMAP_IDS.map(async (id) => ({ id, entries: await sitemapEntries(id, now) })),
  );
  const children = listed.map((child) => ({
    loc: `${SITE_URL}${sitemapChildPath(child.id)}`,
    lastmod: latestEntryLastModified(child.entries, now),
  }));
  return renderSitemapIndex(children);
}

export async function sitemapChildXml(id: SitemapId, now = new Date()): Promise<string> {
  const entries = await sitemapEntries(id, now);
  if (entries.length > SITEMAP_URL_LIMIT) {
    throw new Error(`Sitemap ${id} has ${entries.length} URLs`);
  }
  const xml = renderUrlset(entries);
  const bytes = Buffer.byteLength(xml, "utf8");
  if (bytes > SITEMAP_BYTE_LIMIT) {
    throw new Error(`Sitemap ${id} is ${bytes} bytes`);
  }
  return xml;
}

export function xmlResponse(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": SITEMAP_XML_CONTENT_TYPE,
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

function latestEntryLastModified(entries: MetadataRoute.Sitemap, fallback: Date): Date {
  let latest = Number.NEGATIVE_INFINITY;
  for (const entry of entries) {
    const value = entry.lastModified;
    const time = value instanceof Date ? value.getTime() : typeof value === "string" ? Date.parse(value) : Number.NaN;
    if (Number.isFinite(time) && time > latest) {
      latest = time;
    }
  }
  return Number.isFinite(latest) ? new Date(latest) : fallback;
}

function renderSitemapIndex(children: readonly { loc: string; lastmod: Date }[]): string {
  const body = children
    .map(
      (child) =>
        `<sitemap>\n<loc>${escapeXml(child.loc)}</loc>\n<lastmod>${escapeXml(child.lastmod.toISOString())}</lastmod>\n</sitemap>\n`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}</sitemapindex>\n`;
}

function renderUrlset(entries: MetadataRoute.Sitemap): string {
  let content = '<?xml version="1.0" encoding="UTF-8"?>\n';
  content += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n';
  for (const item of entries) {
    content += "<url>\n";
    content += `<loc>${escapeXml(item.url)}</loc>\n`;
    if (item.lastModified) {
      const serialized = item.lastModified instanceof Date ? item.lastModified.toISOString() : item.lastModified;
      content += `<lastmod>${escapeXml(serialized)}</lastmod>\n`;
    }
    if (item.changeFrequency) {
      content += `<changefreq>${escapeXml(item.changeFrequency)}</changefreq>\n`;
    }
    if (typeof item.priority === "number") {
      content += `<priority>${item.priority}</priority>\n`;
    }
    content += "</url>\n";
  }
  content += "</urlset>\n";
  return content;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function warningStamp(archive: WarningsArchive | null): Date | undefined {
  const latest = archive ? latestPublishedAt(archive) : null;
  if (!latest) {
    return undefined;
  }
  const date = new Date(latest);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Notice-day URLs. Kept beside the static list so a sitemap lastmod rewrite stays easy to rebase. */
function warningDayEntries(archive: WarningsArchive | null): MetadataRoute.Sitemap {
  if (!archive) {
    return [];
  }
  const latestByDate = new Map<string, string>();
  for (const notice of archive.notices) {
    if (!notice.period_date) {
      continue;
    }
    const current = latestByDate.get(notice.period_date);
    if (!current || notice.published_at > current) {
      latestByDate.set(notice.period_date, notice.published_at);
    }
  }
  return [...latestByDate.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([date, published]) => ({
      url: `${SITE_URL}/system/warnings/${date}`,
      changeFrequency: "daily" as const,
      priority: 0.6,
      lastModified: new Date(published),
    }));
}

function pageEntries(stamps: SitemapStamps): MetadataRoute.Sitemap {
  return SITEMAP_PATHS.map((entry) => {
    const lastModified = pageLastModified(entry.path, stamps);
    return {
      url: `${SITE_URL}${entry.path}`,
      changeFrequency: entry.changeFrequency,
      priority: entry.priority,
      ...(lastModified ? { lastModified } : {}),
    };
  });
}

function assetEntries(lastModified: Date): MetadataRoute.Sitemap {
  return loadAssetCatalogue()
    .rows.filter(assetDetailIndexable)
    .map((row) => ({
      url: `${SITE_URL}${assetHref(row)}`,
      changeFrequency: "monthly" as const,
      priority: 0.4,
      lastModified,
    }));
}

function projectEntries(now: Date): MetadataRoute.Sitemap {
  const catalogue = loadProjectCatalogue();
  const snapshot = catalogueLastModified().projects;
  return catalogue.projects.filter(projectDetailIndexable).map((project) => ({
    url: `${SITE_URL}${projectPath(project.project_id, project.name)}`,
    changeFrequency: "weekly" as const,
    priority: 0.4,
    lastModified: projectRecordLastModified(project, catalogue.changes.events, now) ?? snapshot,
  }));
}

async function sitemapStamps(now: Date): Promise<SitemapStamps> {
  const [snapshots, prices, balancing, powerCuts] = await Promise.all([
    peekWarmedPipe<EnergySnapshot>("snapshots_range", getHeadlineSnapshotsQueryParams(now), {
      range: "24h",
      now,
    }),
    peekLatestPrices(now),
    readBalancingRelease().catch(() => null),
    loadPowerCutsSnapshot().catch(() => null),
  ]);
  const generated = balancing?.generated_at ? new Date(balancing.generated_at) : undefined;
  const fetched = powerCuts?.fetchedAt ? new Date(powerCuts.fetchedAt) : undefined;
  return {
    grid: gridTimestamp(snapshots, now),
    gas: latestCommodityTimestamp(prices),
    balancing: generated && !Number.isNaN(generated.getTime()) ? generated : undefined,
    powerCuts: fetched && !Number.isNaN(fetched.getTime()) ? fetched : ofgemCiCmlDataDate(),
  };
}

function gridTimestamp(rows: EnergySnapshot[] | null, now: Date): Date | undefined {
  const latest = latestObservedTimestamp(
    (rows ?? []).map((row) => row.timestamp),
    now,
  );
  if (!latest) {
    return undefined;
  }
  const date = parseUtcDateTime(latest);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function instantOrEpoch(value: unknown): Date {
  if (typeof value !== "string") {
    return new Date(0);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}
