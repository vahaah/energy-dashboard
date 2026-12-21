import { normalizePostcode, parseOutwardCode } from "@/lib/postcode/parse";
import { parsePostcodeSector } from "@/lib/postcode/sector";

export type AreaQuery =
  | { kind: "full"; outward: string; inward: string; normalised: string; label: string }
  | { kind: "sector"; outward: string; digit: string; label: string }
  | { kind: "outward"; outward: string; label: string };

const OUTWARD_TOKEN = /^[A-Z]{1,2}\d[A-Z\d]?$/;

/** `SW1` matches `SW1` and `SW1A`, and does not match `SW10`. */
export function outwardMatches(outward: string, query: string): boolean {
  if (outward === query || query.startsWith(outward)) {
    return true;
  }
  if (!outward.startsWith(query)) {
    return false;
  }
  const next = outward[query.length];
  const previous = query[query.length - 1];
  if (next && previous && /\d/.test(previous) && /\d/.test(next)) {
    return false;
  }
  return true;
}

export function parseAreaQuery(input: string): AreaQuery | null {
  const trimmed = input.trim();
  if (trimmed.length === 0 || trimmed.length > 16) {
    return null;
  }
  const full = normalizePostcode(trimmed);
  if (full) {
    return {
      kind: "full",
      outward: full.outward,
      inward: full.inward,
      normalised: full.normalised,
      label: `${full.outward} ${full.inward}`,
    };
  }
  const sector = parsePostcodeSector(trimmed);
  if (sector && /\s/.test(trimmed)) {
    return { kind: "sector", outward: sector.outward, digit: sector.digit, label: sector.label };
  }
  const outward = parseOutwardCode(trimmed);
  if (outward) {
    return { kind: "outward", outward, label: outward };
  }
  return null;
}

function incidentOutward(value: string): string | null {
  const full = normalizePostcode(value);
  if (full) {
    return full.outward;
  }
  const sector = parsePostcodeSector(value);
  if (sector) {
    return sector.outward;
  }
  const compact = value.trim().toUpperCase().replace(/\s+/g, "");
  return OUTWARD_TOKEN.test(compact) ? compact : null;
}

function incidentSector(value: string): { outward: string; digit: string } | null {
  const full = normalizePostcode(value);
  if (full) {
    return { outward: full.outward, digit: full.inward[0] ?? "" };
  }
  const sector = parsePostcodeSector(value);
  return sector ? { outward: sector.outward, digit: sector.digit } : null;
}

function incidentFull(value: string): string | null {
  return normalizePostcode(value)?.normalised ?? null;
}

/** True when a reported incident postcode covers the visitor's query. */
export function incidentCoversQuery(postcodes: readonly string[], query: AreaQuery): boolean {
  return postcodes.some((postcode) => {
    switch (query.kind) {
      case "full": {
        const full = incidentFull(postcode);
        if (full != null) {
          return full === query.normalised;
        }
        const sector = parsePostcodeSector(postcode);
        return sector != null && sector.outward === query.outward && sector.digit === query.inward[0];
      }
      case "sector": {
        const sector = incidentSector(postcode);
        if (sector && sector.outward === query.outward && sector.digit === query.digit) {
          return true;
        }
        const outward = incidentOutward(postcode);
        return outward != null && outward === query.outward && incidentSector(postcode) == null;
      }
      case "outward": {
        const outward = incidentOutward(postcode);
        return outward != null && outwardMatches(outward, query.outward);
      }
      default: {
        const exhaustive: never = query;
        return exhaustive;
      }
    }
  });
}

export function isNorthernIrelandQuery(query: AreaQuery): boolean {
  return query.outward.startsWith("BT");
}
