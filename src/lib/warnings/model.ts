import { addUtcDays, formatLondonDayMonthYear, getLondonDate } from "@/lib/london-time";
import type { WarningKind, WarningNotice, WarningsArchive } from "@/lib/warnings/schema";

export type NoticeAction = "issue" | "revision" | "cancellation";

export type MarginDay = {
  date: string;
  notices: number;
  cancellations: number;
  excludedPeakMw: number | null;
  latestPublishedAt: string;
};

export type MarginYear = {
  year: number;
  notices: number;
  days: number;
  cancellations: number;
  firstDate: string | null;
  peakExcludedMw: number | null;
  peakExcludedDate: string | null;
  byDay: MarginDay[];
};

export type ActiveWarning = {
  notice: WarningNotice;
  action: NoticeAction;
};

const KIND_ORDER: readonly WarningKind[] = [
  "electricity_margin_notice",
  "high_risk_of_demand_reduction",
  "demand_control",
  "capacity_market_notice",
  "negative_reserve",
];

export function noticeAction(notice: WarningNotice, earlier: readonly WarningNotice[]): NoticeAction {
  if (notice.cancellation) {
    return "cancellation";
  }
  const prior = earlier.some(
    (row) =>
      row.id !== notice.id &&
      !row.cancellation &&
      row.kind === notice.kind &&
      row.period_date != null &&
      row.period_date === notice.period_date &&
      row.published_at <= notice.published_at,
  );
  return prior ? "revision" : "issue";
}

export function marginYear(notices: readonly WarningNotice[], year: number): MarginYear {
  const rows = notices.filter(
    (notice) => notice.kind === "electricity_margin_notice" && notice.period_date?.startsWith(`${year}-`),
  );
  const issues = rows.filter((notice) => !notice.cancellation);
  const byDate = new Map<string, MarginDay>();
  for (const notice of rows) {
    const date = notice.period_date;
    if (!date) {
      continue;
    }
    const current = byDate.get(date) ?? {
      date,
      notices: 0,
      cancellations: 0,
      excludedPeakMw: null,
      latestPublishedAt: notice.published_at,
    };
    if (notice.cancellation) {
      current.cancellations += 1;
    } else {
      current.notices += 1;
      if (notice.constraint_excluded_mw != null) {
        current.excludedPeakMw = Math.max(current.excludedPeakMw ?? 0, notice.constraint_excluded_mw);
      }
    }
    if (notice.published_at > current.latestPublishedAt) {
      current.latestPublishedAt = notice.published_at;
    }
    byDate.set(date, current);
  }
  const byDay = [...byDate.values()]
    .filter((day) => day.notices > 0)
    .sort((left, right) => left.date.localeCompare(right.date));
  let peakExcludedMw: number | null = null;
  let peakExcludedDate: string | null = null;
  for (const day of byDay) {
    if (day.excludedPeakMw != null && (peakExcludedMw == null || day.excludedPeakMw > peakExcludedMw)) {
      peakExcludedMw = day.excludedPeakMw;
      peakExcludedDate = day.date;
    }
  }
  return {
    year,
    notices: issues.length,
    days: byDay.length,
    cancellations: rows.filter((notice) => notice.cancellation).length,
    firstDate: byDay[0]?.date ?? null,
    peakExcludedMw,
    peakExcludedDate,
    byDay,
  };
}

export function recentMargin(notices: readonly WarningNotice[], now: Date, days = 30): MarginYear {
  const end = getLondonDate(now);
  const start = addUtcDays(end, -(days - 1));
  const year = Number(end.slice(0, 4));
  const window = notices.filter((notice) => {
    const date = notice.period_date;
    return (
      notice.kind === "electricity_margin_notice" &&
      date != null &&
      date >= start &&
      date <= end
    );
  });
  const counted = marginYear(window, year);
  const extraYears = new Set(
    window.flatMap((notice) => (notice.period_date ? [notice.period_date.slice(0, 4)] : [])),
  );
  if (extraYears.size <= 1) {
    return counted;
  }
  const issues = window.filter((notice) => !notice.cancellation && notice.period_date);
  const dates = [...new Set(issues.map((notice) => notice.period_date as string))].sort();
  return { ...counted, notices: issues.length, days: dates.length };
}

export function activeWarnings(notices: readonly WarningNotice[], now: Date): ActiveWarning[] {
  const nowIso = now.toISOString();
  const groups = new Map<string, WarningNotice[]>();
  for (const notice of notices) {
    if (!notice.period_date) {
      continue;
    }
    const key = `${notice.kind}|${notice.period_date}`;
    const group = groups.get(key) ?? [];
    group.push(notice);
    groups.set(key, group);
  }
  const active: ActiveWarning[] = [];
  for (const group of groups.values()) {
    const ordered = group.filter((notice) => notice.published_at <= nowIso).sort((left, right) => {
      const published = left.published_at.localeCompare(right.published_at);
      return published === 0 ? left.id.localeCompare(right.id) : published;
    });
    const latest = ordered[ordered.length - 1];
    if (!latest || latest.cancellation || !latest.period_end || latest.period_end <= nowIso) {
      continue;
    }
    active.push({ notice: latest, action: noticeAction(latest, ordered) });
  }
  return active.sort((left, right) => {
    const kind = KIND_ORDER.indexOf(left.notice.kind) - KIND_ORDER.indexOf(right.notice.kind);
    return kind === 0 ? left.notice.published_at.localeCompare(right.notice.published_at) : kind;
  });
}

export function noticesOnDate(notices: readonly WarningNotice[], date: string): WarningNotice[] {
  return notices
    .filter((notice) => notice.period_date === date)
    .sort((left, right) => left.published_at.localeCompare(right.published_at) || left.id.localeCompare(right.id));
}

export function latestPublishedAt(archive: WarningsArchive): string | null {
  let latest: string | null = null;
  for (const notice of archive.notices) {
    if (latest == null || notice.published_at > latest) {
      latest = notice.published_at;
    }
  }
  return latest;
}

export function monthCells(year: number, month: number): Array<{ date: string | null }> {
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const lead = (first + 6) % 7;
  const cells: Array<{ date: string | null }> = [];
  for (let index = 0; index < lead; index += 1) {
    cells.push({ date: null });
  }
  for (let day = 1; day <= days; day += 1) {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    cells.push({ date });
  }
  return cells;
}

export function formatNoticeDate(isoDate: string): string {
  return formatLondonDayMonthYear(isoDate);
}

export function formatMw(value: number): string {
  return new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(value);
}
