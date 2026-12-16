import { z } from "zod";
import raw from "../../data/explained/price-cap-history.json";
import { OGL_V3_ATTRIBUTION, OGL_V3_LICENCE_URL } from "@/lib/attribution";
import { formatLondonDayMonthYear } from "@/lib/london-time";

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const sourceSchema = z
  .object({
    id: z.string().min(1),
    publisher: z.string().min(1),
    title: z.string().min(1),
    url: z.string().regex(/^https:\/\/\S+$/),
  })
  .strict();

const periodSchema = z
  .object({
    from: day,
    to: day,
    label: z.string().min(1),
    cap_level_gbp: z.number().int().positive(),
    cap_in_effect_gbp: z.number().int().positive(),
    mechanism: z.enum(["price_cap", "energy_price_guarantee"]),
    electricity_kwh: z.number().int().positive(),
    gas_kwh: z.number().int().positive(),
    electricity_unit_p_per_kwh: z.number().positive().nullable(),
    electricity_standing_p_per_day: z.number().positive().nullable(),
    gas_unit_p_per_kwh: z.number().positive().nullable(),
    gas_standing_p_per_day: z.number().positive().nullable(),
    source_id: z.string().min(1),
    announced_on: day.nullable(),
    note: z.string().nullable(),
  })
  .strict();

const fileSchema = z
  .object({
    catalogue_schema_version: z.literal(1),
    reviewed_on: day,
    licence: z.literal("Open Government Licence v3.0"),
    licence_url: z.literal(OGL_V3_LICENCE_URL),
    attribution: z.literal(OGL_V3_ATTRIBUTION),
    geography: z.literal("GB"),
    payment: z.literal("direct_debit"),
    fuel: z.literal("dual_fuel"),
    notes: z.array(z.string().min(1)).min(1),
    sources: z.array(sourceSchema).min(1),
    periods: z.array(periodSchema).min(1),
  })
  .strict();

export type PriceCapHistoryPeriod = z.infer<typeof periodSchema>;
export type PriceCapHistoryFile = z.infer<typeof fileSchema>;

export const PRICE_CAP_HISTORY_PATH = "/explained/price-cap/history";
export const PRICE_CAP_HISTORY_EMBED_PATH = "/explained/price-cap/history/embed";
export const PRICE_CAP_HISTORY_CSV_PATH = "/explained/price-cap/history.csv";
export const PRICE_CAP_HISTORY_TITLE = "Ofgem price cap history | Grid";
export const PRICE_CAP_HISTORY_DESCRIPTION =
  "Ofgem's typical dual-fuel price cap since 2019, by cap period, with Direct Debit unit rates where Ofgem published a GB average.";
export const PRICE_CAP_HISTORY_H1 = "How has the Ofgem price cap changed?";

const parsed = fileSchema.parse(raw);

export function loadPriceCapHistory(): PriceCapHistoryFile {
  return parsed;
}

export function priceCapHistoryReviewedLabel(): string {
  return formatLondonDayMonthYear(parsed.reviewed_on);
}

/** Latest announcement Grid holds. Periods with no announcement date stay out. */
export function priceCapHistoryDataDate(): Date {
  let latest = 0;
  for (const period of parsed.periods) {
    if (!period.announced_on) {
      continue;
    }
    const time = Date.parse(`${period.announced_on}T00:00:00.000Z`);
    if (time > latest) {
      latest = time;
    }
  }
  return new Date(latest);
}

export function priceCapPageDataDate(): Date {
  return priceCapHistoryDataDate();
}

export function historySource(id: string) {
  const source = parsed.sources.find((item) => item.id === id);
  if (!source) {
    throw new Error(`Unknown price cap history source ${id}`);
  }
  return source;
}

export function priceCapHistoryCsv(file: PriceCapHistoryFile = parsed): string {
  const headers = [
    "period",
    "from",
    "to",
    "cap_level_gbp",
    "cap_in_effect_gbp",
    "mechanism",
    "electricity_kwh",
    "gas_kwh",
    "electricity_unit_p_per_kwh",
    "electricity_standing_p_per_day",
    "gas_unit_p_per_kwh",
    "gas_standing_p_per_day",
    "announced_on",
    "source_url",
    "note",
  ];
  const lines = [headers.join(",")];
  for (const period of file.periods) {
    const source = historySource(period.source_id);
    lines.push(
      [
        csvCell(period.label),
        period.from,
        period.to,
        String(period.cap_level_gbp),
        String(period.cap_in_effect_gbp),
        period.mechanism,
        String(period.electricity_kwh),
        String(period.gas_kwh),
        rateCell(period.electricity_unit_p_per_kwh),
        rateCell(period.electricity_standing_p_per_day),
        rateCell(period.gas_unit_p_per_kwh),
        rateCell(period.gas_standing_p_per_day),
        period.announced_on ?? "",
        source.url,
        csvCell(period.note ?? ""),
      ].join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}

function rateCell(value: number | null): string {
  return value === null ? "" : String(value);
}

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

export type HistoryBar = {
  label: string;
  level: number;
  inEffect: number;
  guarantee: boolean;
};

export function historyBillBars(file: PriceCapHistoryFile = parsed): HistoryBar[] {
  return file.periods.map((period) => ({
    label: period.label,
    level: period.cap_level_gbp,
    inEffect: period.cap_in_effect_gbp,
    guarantee: period.mechanism === "energy_price_guarantee",
  }));
}

export type HistoryRatePoint = {
  label: string;
  electricity: number | null;
  gas: number | null;
};

export function historyRatePoints(file: PriceCapHistoryFile = parsed): HistoryRatePoint[] {
  return file.periods.map((period) => ({
    label: period.label,
    electricity: period.electricity_unit_p_per_kwh,
    gas: period.gas_unit_p_per_kwh,
  }));
}
