import { z } from "zod";

/** Adequacy notices kept from SYSWARN. Trade prices, IT outages and the Demand Flexibility Service are not stored. */
export const WARNING_KINDS = [
  "electricity_margin_notice",
  "high_risk_of_demand_reduction",
  "capacity_market_notice",
  "negative_reserve",
  "demand_control",
] as const;

export type WarningKind = (typeof WARNING_KINDS)[number];

const kindSchema = z.enum(WARNING_KINDS);
const instant = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const clock = z.string().regex(/^\d{2}:\d{2}$/);

export const warningNoticeSchema = z
  .object({
    id: z.string().regex(/^[a-f0-9]{16}$/),
    warning_type: z.string().min(1),
    kind: kindSchema,
    cancellation: z.boolean(),
    published_at: instant,
    period_date: day.nullable(),
    period_from: clock.nullable(),
    period_to: clock.nullable(),
    period_start: instant.nullable(),
    period_end: instant.nullable(),
    shortfall_mw: z.number().finite().nullable(),
    contingency_mw: z.number().finite().nullable(),
    constraint_excluded_mw: z.number().finite().nullable(),
    text: z.string().min(1),
  })
  .strict();

export type WarningNotice = z.infer<typeof warningNoticeSchema>;

export const warningsArchiveSchema = z
  .object({
    schema_version: z.literal(1),
    dataset: z.literal("SYSWARN"),
    source_url: z.string().url(),
    fetched_at: instant,
    notices: z.array(warningNoticeSchema),
  })
  .strict();

export type WarningsArchive = z.infer<typeof warningsArchiveSchema>;

export const SYSWARN_URL = "https://data.elexon.co.uk/bmrs/api/v1/datasets/SYSWARN";
