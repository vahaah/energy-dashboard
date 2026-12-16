import { createHash } from "node:crypto";
import { londonDateTimeToUtc } from "@/lib/london-time";
import {
  SYSWARN_URL,
  type WarningKind,
  type WarningNotice,
  type WarningsArchive,
  warningNoticeSchema,
} from "@/lib/warnings/schema";

export type SyswarnRow = {
  dataset?: string;
  publishTime?: string;
  warningType?: string;
  warningText?: string;
};

const KIND_BY_TYPE: Record<string, WarningKind> = {
  "ELECTRICITY MARGIN NOTICE": "electricity_margin_notice",
  "HIGH RISK OF DEMAND REDUCTION": "high_risk_of_demand_reduction",
  "CAPACITY MARKET NOTICE": "capacity_market_notice",
  "NEGATIVE RESERVE ACTIVE POWER MARGIN": "negative_reserve",
  "DEMAND CONTROL IMMINENT": "demand_control",
};

const SPANNING =
  /from\s+(\d{1,2}:\d{2})\s*hrs?\s+on\s+(\d{1,2}\/\d{1,2}\/\d{4})\s+to\s+(\d{1,2}:\d{2})\s*hrs?\s+on\s+(\d{1,2}\/\d{1,2}\/\d{4})/i;
const SAME_DAY =
  /from\s+(\d{1,2}:\d{2})\s*hrs?\s+to\s+(\d{1,2}:\d{2})\s*hrs?\s+on\s+[A-Za-z]+\s+(\d{1,2}\/\d{1,2}\/\d{4})/i;
const COMMENCEMENT =
  /(?:Commencement time of notice|cancelled from)\s*:?\s*(\d{1,2}:\d{2})\s+on\s+(\d{1,2}\/\d{1,2}\/\d{4})/i;
const SHORTFALL = /System margin shortfall\s+([\d,]+)\s*MW/i;
const EXCLUDED = /([\d,]+)\s*MW of generation is excluded/i;
const CONTINGENCY = /contingency requirement is\s+([\d,]+)\s*MW/i;
const CANCELLED = /CANCELLATION|has been cancelled|Notice Cancelled/i;

export function normaliseWarningText(raw: string): string {
  return raw
    .replace(/\r/g, "")
    .replace(/\\r/g, "")
    .replace(/\\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function kindForWarningType(warningType: string): WarningKind | null {
  return KIND_BY_TYPE[warningType.trim().toUpperCase()] ?? null;
}

function padClock(value: string): string {
  const [hour, minute] = value.split(":");
  return `${hour.padStart(2, "0")}:${minute.padStart(2, "0")}`;
}

function dmyToIso(value: string): string {
  const [day, month, year] = value.split("/");
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function wallToUtc(isoDate: string, clock: string): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const [hour, minute] = clock.split(":").map(Number);
  return londonDateTimeToUtc(year, month, day, hour, minute, 0).toISOString();
}

function addDays(isoDate: string, days: number): string {
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function integerMw(value: string): number {
  return Number(value.replaceAll(",", ""));
}

function clipBoilerplate(text: string): string {
  const cut = text.search(/\*{6,}|Information Note\s*:/i);
  const body = cut > 80 ? text.slice(0, cut) : text;
  return body.trim().slice(0, 4000);
}

type Window = {
  period_date: string;
  period_from: string;
  period_to: string | null;
  period_start: string;
  period_end: string;
};

function parseWindow(flat: string): Window | null {
  const spanning = SPANNING.exec(flat);
  if (spanning) {
    const period_from = padClock(spanning[1]);
    const startDate = dmyToIso(spanning[2]);
    const period_to = padClock(spanning[3]);
    const endDate = dmyToIso(spanning[4]);
    return {
      period_date: startDate,
      period_from,
      period_to,
      period_start: wallToUtc(startDate, period_from),
      period_end: wallToUtc(endDate, period_to),
    } satisfies Window;
  }
  const sameDay = SAME_DAY.exec(flat);
  if (sameDay) {
    const period_from = padClock(sameDay[1]);
    const period_to = padClock(sameDay[2]);
    const period_date = dmyToIso(sameDay[3]);
    let endDate = period_date;
    if (period_to <= period_from) {
      endDate = addDays(period_date, 1);
    }
    return {
      period_date,
      period_from,
      period_to,
      period_start: wallToUtc(period_date, period_from),
      period_end: wallToUtc(endDate, period_to),
    };
  }
  const commencement = COMMENCEMENT.exec(flat);
  if (commencement) {
    const period_from = padClock(commencement[1]);
    const period_date = dmyToIso(commencement[2]);
    return {
      period_date,
      period_from,
      period_to: null,
      period_start: wallToUtc(period_date, period_from),
      period_end: wallToUtc(addDays(period_date, 1), "00:00"),
    };
  }
  return null;
}

export function noticeFromRow(row: SyswarnRow): WarningNotice | null {
  const warningType = row.warningType?.trim();
  const published = row.publishTime?.trim();
  const raw = row.warningText;
  if (!warningType || !published || !raw) {
    return null;
  }
  const kind = kindForWarningType(warningType);
  if (!kind) {
    return null;
  }
  const publishedDate = new Date(published);
  if (Number.isNaN(publishedDate.getTime())) {
    return null;
  }
  const text = clipBoilerplate(normaliseWarningText(raw));
  const flat = text.replace(/\s+/g, " ");
  const window = parseWindow(flat);
  const shortfall = SHORTFALL.exec(flat);
  const excluded = EXCLUDED.exec(flat);
  const contingency = CONTINGENCY.exec(flat);
  const id = createHash("sha256").update(`${published}\n${warningType}\n${text}`).digest("hex").slice(0, 16);
  const notice = {
    id,
    warning_type: warningType,
    kind,
    cancellation: CANCELLED.test(flat),
    published_at: publishedDate.toISOString(),
    period_date: window?.period_date ?? null,
    period_from: window?.period_from ?? null,
    period_to: window?.period_to ?? null,
    period_start: window?.period_start ?? null,
    period_end: window?.period_end ?? null,
    shortfall_mw: shortfall ? integerMw(shortfall[1]) : null,
    contingency_mw: contingency ? integerMw(contingency[1]) : null,
    constraint_excluded_mw: excluded ? integerMw(excluded[1]) : null,
    text,
  };
  const parsed = warningNoticeSchema.safeParse(notice);
  return parsed.success ? parsed.data : null;
}

export function noticesFromRows(rows: readonly SyswarnRow[]): WarningNotice[] {
  const byId = new Map<string, WarningNotice>();
  for (const row of rows) {
    const notice = noticeFromRow(row);
    if (notice) {
      byId.set(notice.id, notice);
    }
  }
  return [...byId.values()].sort((left, right) => {
    const published = left.published_at.localeCompare(right.published_at);
    return published === 0 ? left.id.localeCompare(right.id) : published;
  });
}

export function mergeNotices(
  existing: readonly WarningNotice[],
  incoming: readonly WarningNotice[],
): WarningNotice[] {
  const byId = new Map<string, WarningNotice>();
  for (const notice of existing) {
    byId.set(notice.id, notice);
  }
  for (const notice of incoming) {
    byId.set(notice.id, notice);
  }
  return [...byId.values()].sort((left, right) => {
    const published = left.published_at.localeCompare(right.published_at);
    return published === 0 ? left.id.localeCompare(right.id) : published;
  });
}

export function buildArchive(notices: readonly WarningNotice[], fetchedAt: Date): WarningsArchive {
  return {
    schema_version: 1,
    dataset: "SYSWARN",
    source_url: SYSWARN_URL,
    fetched_at: fetchedAt.toISOString(),
    notices: [...notices],
  };
}
