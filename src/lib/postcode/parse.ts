const COMPACT = /^([A-Z]{1,2}\d[A-Z\d]?)(\d[A-Z]{2})$/;
const OUTWARD = /^[A-Z]{1,2}\d[A-Z\d]?$/;

export type ParsedPostcode = {
  outward: string;
  inward: string;
  normalised: string;
};

/** Upper case, no spaces. Null when the string is not a UK postcode. */
export function normalizePostcode(input: string): ParsedPostcode | null {
  const compact = input.trim().toUpperCase().replace(/\s+/g, "");
  const match = COMPACT.exec(compact);
  const outward = match?.[1];
  const inward = match?.[2];
  if (!outward || !inward) {
    return null;
  }
  return { outward, inward, normalised: `${outward}${inward}` };
}

export function splitNormalised(normalised: string): ParsedPostcode | null {
  return normalizePostcode(normalised);
}

/** Outward code only. `HU11`, `SW1A`, `M1`. A space means a sector or a full postcode. */
export function parseOutwardCode(input: string): string | null {
  const trimmed = input.trim().toUpperCase();
  if (/\s/.test(trimmed)) {
    return null;
  }
  return OUTWARD.test(trimmed) ? trimmed : null;
}
