import { cleanCountry, cleanName, parseCsv, parseNumber } from "@/lib/catalogue/assets/parse";
import { osgbToWgs84 } from "@/lib/catalogue/assets/osgb";
import { latestDate, parseUkDate } from "@/lib/projects/dates";

const EMPTY_PLACE = new Set(["not set", "n/a", "na", "unknown", "not available", "none", "-", "--"]);

const GRANTED_COLUMN = "Planning Permission  Granted";

export type RepdPlace = {
  ref: string;
  county: string | null;
  localPlanningAuthority: string | null;
  latitude: number | null;
  longitude: number | null;
  applicationSubmitted: string | null;
  permissionGranted: string | null;
  constructionStarted: string | null;
  operationalOn: string | null;
  recordUpdated: string | null;
  region: string | null;
  country: "England" | "Scotland" | "Wales" | null;
};

export function publishedPlace(value: string | null | undefined): string | null {
  const cleaned = cleanCountry(value ?? null);
  if (!cleaned || EMPTY_PLACE.has(cleaned.toLowerCase())) {
    return null;
  }
  return cleaned;
}

/** Great Britain, excluding the origin. Northern Ireland grid squares fall outside this box. */
export function inGreatBritain(latitude: number, longitude: number): boolean {
  return (
    latitude >= 49.5 &&
    latitude <= 61 &&
    longitude >= -8.7 &&
    longitude <= 2.2 &&
    !(latitude === 0 && longitude === 0)
  );
}

function column(header: readonly string[], name: string): number {
  const index = header.findIndex((cell) => cell.trim() === name);
  if (index < 0) {
    throw new Error(`REPD column missing: ${name}`);
  }
  return index;
}

function cell(row: readonly string[], index: number): string {
  return row[index] ?? "";
}

function britain(value: string | null): RepdPlace["country"] {
  if (value === "England" || value === "Scotland" || value === "Wales") {
    return value;
  }
  return null;
}

function coordinates(easting: number | null, northing: number | null): { latitude: number | null; longitude: number | null } {
  if (easting === null || northing === null) {
    return { latitude: null, longitude: null };
  }
  const point = osgbToWgs84(easting, northing);
  if (!point || !inGreatBritain(point.latitude, point.longitude)) {
    return { latitude: null, longitude: null };
  }
  return point;
}

/**
 * County, local planning authority, British National Grid converted to WGS84,
 * and the milestone dates REPD publishes. One row per Ref ID. The first row wins.
 */
export function parseRepdPlaces(text: string): Map<string, RepdPlace> {
  const table = parseCsv(text);
  const header = table[0];
  if (!header) {
    throw new Error("REPD extract is empty");
  }
  const refIndex = column(header, "Ref ID");
  const countyIndex = column(header, "County");
  const regionIndex = column(header, "Region");
  const countryIndex = column(header, "Country");
  const eastingIndex = column(header, "X-coordinate");
  const northingIndex = column(header, "Y-coordinate");
  const authorityIndex = column(header, "Planning Authority");
  const submittedIndex = column(header, "Planning Application Submitted");
  const appealGrantedIndex = column(header, "Appeal Granted");
  const grantedIndex = column(header, GRANTED_COLUMN);
  const sosGrantedIndex = column(header, "Secretary of State - Granted");
  const constructionIndex = column(header, "Under Construction");
  const operationalIndex = column(header, "Operational");
  const updatedIndex = column(header, "Record Last Updated (dd/mm/yyyy)");

  const places = new Map<string, RepdPlace>();
  for (const row of table.slice(1)) {
    const ref = cleanName(cell(row, refIndex));
    if (ref.length === 0 || places.has(ref)) {
      continue;
    }
    const point = coordinates(parseNumber(cell(row, eastingIndex)), parseNumber(cell(row, northingIndex)));
    places.set(ref, {
      ref,
      county: publishedPlace(cell(row, countyIndex)),
      localPlanningAuthority: publishedPlace(cell(row, authorityIndex)),
      latitude: point.latitude,
      longitude: point.longitude,
      applicationSubmitted: parseUkDate(cell(row, submittedIndex)),
      permissionGranted: latestDate([
        parseUkDate(cell(row, grantedIndex)),
        parseUkDate(cell(row, appealGrantedIndex)),
        parseUkDate(cell(row, sosGrantedIndex)),
      ]),
      constructionStarted: parseUkDate(cell(row, constructionIndex)),
      operationalOn: parseUkDate(cell(row, operationalIndex)),
      recordUpdated: parseUkDate(cell(row, updatedIndex)),
      region: publishedPlace(cell(row, regionIndex)),
      country: britain(publishedPlace(cell(row, countryIndex))),
    });
  }
  return places;
}
