import { OGL_V3_ATTRIBUTION, OGL_V3_LICENCE_URL } from "@/lib/attribution";
import type { DirectDebitRate } from "@/lib/price-cap";

/**
 * Ofgem Direct Debit single-rate electricity and gas unit rates and standing
 * charges by region. Checked 26 December 2026 against the tables Ofgem embeds
 * on the unit-rates page. GB averages match the published cap averages.
 *
 * https://www.ofgem.gov.uk/your-energy-supply/your-energy-bill/energy-price-cap-unit-rates-and-standing-charges
 */
export const OFGEM_PRICE_CAP_RATES_URL =
  "https://www.ofgem.gov.uk/your-energy-supply/your-energy-bill/energy-price-cap-unit-rates-and-standing-charges";

export const PRICE_CAP_REGION_SOURCE = {
  publisher: "Ofgem",
  title: "Energy price cap unit rates and standing charges",
  url: OFGEM_PRICE_CAP_RATES_URL,
  licence: "Open Government Licence v3.0",
  licenceUrl: OGL_V3_LICENCE_URL,
  attribution: OGL_V3_ATTRIBUTION,
  retrievedOn: "2026-12-26",
  payment: "direct_debit",
  electricityMeter: "single_rate",
} as const;

export type PriceCapRegionId =
  | "gb-average"
  | "north-western-england"
  | "north-eastern-england"
  | "yorkshire"
  | "northern-scotland"
  | "southern-england"
  | "southern-scotland"
  | "merseyside-and-northern-wales"
  | "london"
  | "south-eastern-england"
  | "eastern-england"
  | "east-midlands"
  | "west-midlands"
  | "south-western-england"
  | "southern-wales";

export type PriceCapRegionRates = {
  id: PriceCapRegionId;
  label: string;
  electricity: DirectDebitRate;
  gas: DirectDebitRate;
};

export type PriceCapRegionalPeriod = {
  periodFrom: string;
  periodTo: string;
  periodLabel: string;
  regions: PriceCapRegionRates[];
};

function rate(unitPencePerKwh: number, standingChargePencePerDay: number): DirectDebitRate {
  return { unitPencePerKwh, standingChargePencePerDay };
}

function region(
  id: PriceCapRegionId,
  label: string,
  electricityUnit: number,
  electricityStanding: number,
  gasUnit: number,
  gasStanding: number,
): PriceCapRegionRates {
  return {
    id,
    label,
    electricity: rate(electricityUnit, electricityStanding),
    gas: rate(gasUnit, gasStanding),
  };
}

/** Direct Debit rates for 1 October to 31 December 2026, from the same Ofgem tables. */
export const PRICE_CAP_REGIONS_OCT_2026: PriceCapRegionalPeriod = {
  periodFrom: "2026-10-01",
  periodTo: "2026-12-31",
  periodLabel: "1 October to 31 December 2026",
  regions: [
    region("gb-average", "Great Britain average", 26.32, 54.83, 7.97, 29.68),
    region("north-western-england", "North Western England", 26.49, 45.68, 7.86, 29.81),
    region("north-eastern-england", "North Eastern England", 25.46, 61.58, 7.92, 29.79),
    region("yorkshire", "Yorkshire", 25.6, 61.67, 7.9, 29.77),
    region("northern-scotland", "Northern Scotland", 26.35, 55.14, 7.87, 29.87),
    region("southern-england", "Southern England", 26.47, 47.81, 8.17, 29.16),
    region("southern-scotland", "Southern Scotland", 26.11, 61.41, 7.87, 29.89),
    region("merseyside-and-northern-wales", "Merseyside and Northern Wales", 27.86, 67.66, 7.91, 30.08),
    region("london", "London", 26.6, 42.92, 8.15, 30.2),
    region("south-eastern-england", "South Eastern England", 26.88, 52.32, 8.05, 29.26),
    region("eastern-england", "Eastern England", 26.61, 51.84, 7.91, 29.34),
    region("east-midlands", "East Midlands", 25.36, 51.45, 7.82, 29.41),
    region("west-midlands", "West Midlands", 25.6, 57.23, 7.9, 29.71),
    region("south-western-england", "South Western England", 26.58, 55.58, 8.12, 29.31),
    region("southern-wales", "Southern Wales", 26.55, 55.41, 8.09, 29.96),
  ],
};

/** Direct Debit rates for 1 January to 31 March 2027. */
export const PRICE_CAP_REGIONS_JAN_2027: PriceCapRegionalPeriod = {
  periodFrom: "2027-01-01",
  periodTo: "2027-03-31",
  periodLabel: "1 January to 31 March 2027",
  regions: [
    region("gb-average", "Great Britain average", 32.69, 54.77, 10.96, 29.65),
    region("north-western-england", "North Western England", 32.85, 45.62, 10.85, 29.78),
    region("north-eastern-england", "North Eastern England", 31.69, 61.51, 10.92, 29.77),
    region("yorkshire", "Yorkshire", 32.11, 61.59, 10.89, 29.73),
    region("northern-scotland", "Northern Scotland", 32.4, 55.07, 10.86, 29.84),
    region("southern-england", "Southern England", 32.78, 47.74, 11.16, 29.1),
    region("southern-scotland", "Southern Scotland", 32.57, 61.33, 10.86, 29.86),
    region("merseyside-and-northern-wales", "Merseyside and Northern Wales", 34.44, 67.59, 10.9, 30.06),
    region("london", "London", 33.08, 42.88, 11.14, 30.19),
    region("south-eastern-england", "South Eastern England", 33.29, 52.25, 11.04, 29.21),
    region("eastern-england", "Eastern England", 33.05, 51.76, 10.9, 29.28),
    region("east-midlands", "East Midlands", 31.65, 51.38, 10.81, 29.37),
    region("west-midlands", "West Midlands", 32.0, 57.16, 10.89, 29.68),
    region("south-western-england", "South Western England", 32.86, 55.51, 11.11, 29.26),
    region("southern-wales", "Southern Wales", 32.92, 55.35, 11.08, 29.94),
  ],
};

export const PRICE_CAP_REGIONAL_PERIODS: PriceCapRegionalPeriod[] = [
  PRICE_CAP_REGIONS_OCT_2026,
  PRICE_CAP_REGIONS_JAN_2027,
];

export function priceCapRegionalPeriod(periodFrom: string): PriceCapRegionalPeriod | null {
  return PRICE_CAP_REGIONAL_PERIODS.find((period) => period.periodFrom === periodFrom) ?? null;
}

export function priceCapRegionRates(
  periodFrom: string,
  regionId: PriceCapRegionId,
): PriceCapRegionRates | null {
  const period = priceCapRegionalPeriod(periodFrom);
  return period?.regions.find((row) => row.id === regionId) ?? null;
}
