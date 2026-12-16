/**
 * County, planning authority, coordinates and milestone dates from DESNZ REPD.
 *
 *   npx tsx scripts/catalogue/project-sites.ts
 *   npx tsx scripts/catalogue/project-sites.ts --offline
 *
 * Uses data/catalogue/raw/repd.csv when it is present. --offline fails if that
 * cache is missing and does not fall through to HTTP. The raw extract stays
 * out of git. TEC-only pipeline batteries are matched only when the name is
 * unique; everyone else is left as published.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { sha256Bytes } from "../../src/lib/catalogue/canonical";
import { parseRepdPlaces } from "../../src/lib/projects/repd-place";
import { energyProjectSchema, REPD_PROJECT_RELEASE_ID } from "../../src/lib/projects/schema";
import {
  PROJECT_SITES_FILE,
  PROJECT_SITES_MANIFEST,
  buildProjectSites,
  projectSitesManifestSchema,
  serialiseProjectSite,
  siteStats,
} from "../../src/lib/projects/sites";

const DOWNLOAD_URL =
  "https://assets.publishing.service.gov.uk/media/6a6cbdc00c36759b5ccaa305/REPD_Publication_Q2_2026.csv";
const TIMEOUT_MS = 20_000;
const RETRIES = 2;

async function fetchExtract(url: string): Promise<Buffer> {
  let last: unknown;
  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { "user-agent": "grid-catalogue/1.0 (energy-dashboard; REPD place import)", accept: "text/csv,*/*" },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.status === 429 || response.status >= 500) {
        throw new Error(`${url} returned ${response.status}`);
      }
      if (!response.ok) {
        throw new Error(`${url} returned ${response.status}`);
      }
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      last = error;
      if (attempt === RETRIES) {
        break;
      }
      await new Promise((resolveWait) => {
        setTimeout(resolveWait, 200 * 2 ** attempt);
      });
    }
  }
  const message = last instanceof Error ? last.message : "REPD download failed";
  throw new Error(message);
}

async function readExtract(): Promise<Buffer> {
  const cache = resolve("data/catalogue/raw/repd.csv");
  if (existsSync(cache)) {
    return readFileSync(cache);
  }
  if (process.argv.includes("--offline")) {
    throw new Error("offline REPD cache is missing data/catalogue/raw/repd.csv");
  }
  const bytes = await fetchExtract(DOWNLOAD_URL);
  return bytes;
}

async function main(): Promise<void> {
  const bytes = await readExtract();
  const places = parseRepdPlaces(new TextDecoder("windows-1252").decode(bytes));
  const projects = readFileSync(resolve("data/catalogue/energy_projects.ndjson"), "utf8")
    .split("\n")
    .filter((line) => line.trim().length > 0)
    .map((line) => energyProjectSchema.parse(JSON.parse(line)));
  const { sites, matches } = buildProjectSites(projects, places);
  const stats = siteStats(projects, sites);
  const manifest = projectSitesManifestSchema.parse({
    catalogue_schema_version: 1,
    source_release_id: REPD_PROJECT_RELEASE_ID,
    download_url: DOWNLOAD_URL,
    extract_sha256: sha256Bytes(bytes),
    bytes: bytes.byteLength,
    ...stats,
  });
  writeFileSync(resolve("data/catalogue", PROJECT_SITES_FILE), `${sites.map(serialiseProjectSite).join("\n")}\n`);
  writeFileSync(resolve("data/catalogue", PROJECT_SITES_MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`);
  console.log(
    JSON.stringify(
      {
        ...stats,
        matches: matches.length,
        exact: matches.filter((match) => match.method === "unique_name").length,
        prefix: matches.filter((match) => match.method === "unique_prefix").length,
      },
      null,
      2,
    ),
  );
}

const entry = process.argv[1] ?? "";
if (entry.endsWith("project-sites.ts")) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
