import { formatLondonDateTimeStamp, getLondonDate } from "@/lib/london-time";
import { ACTION_LABEL, KIND_LABEL, NO_ACTIVE } from "@/lib/warnings/copy";
import {
  activeWarnings,
  formatMw,
  formatNoticeDate,
  marginYear,
  noticeAction,
  recentMargin,
  type ActiveWarning,
  type MarginYear,
  type NoticeAction,
} from "@/lib/warnings/model";
import type { WarningNotice, WarningsArchive } from "@/lib/warnings/schema";

export type TimelineRow = {
  notice: WarningNotice;
  action: NoticeAction;
  actionLabel: string;
  kindLabel: string;
  windowLabel: string;
};

export type WarningsView = {
  active: ActiveWarning[];
  status: string;
  year: MarginYear;
  recent: MarginYear;
  timeline: TimelineRow[];
  updated: string;
  updatedIso: string;
};

export function windowLabel(notice: WarningNotice): string {
  if (notice.period_from && notice.period_to && notice.period_date) {
    return `${notice.period_from}–${notice.period_to} on ${formatNoticeDate(notice.period_date)}`;
  }
  if (notice.period_from && notice.period_date) {
    return `from ${notice.period_from} on ${formatNoticeDate(notice.period_date)}`;
  }
  if (notice.period_date) {
    return formatNoticeDate(notice.period_date);
  }
  return "Period not stated";
}

export function statusSentence(active: readonly ActiveWarning[]): string {
  if (active.length === 0) {
    return NO_ACTIVE;
  }
  const first = active[0].notice;
  const figures = [
    first.shortfall_mw == null ? null : `Shortfall ${formatMw(first.shortfall_mw)} MW`,
    first.constraint_excluded_mw == null
      ? null
      : `${formatMw(first.constraint_excluded_mw)} MW of generation is excluded because of constraints`,
  ].filter((part): part is string => part != null);
  const detail = figures.length > 0 ? ` ${figures.join(". ")}.` : "";
  const extra =
    active.length > 1
      ? ` ${active.length - 1} other ${active.length === 2 ? "warning is" : "warnings are"} also in force.`
      : "";
  return `${KIND_LABEL[first.kind]} in force, ${windowLabel(first)}.${detail}${extra}`;
}

export function buildWarningsView(archive: WarningsArchive, now = new Date()): WarningsView {
  const yearNumber = Number(getLondonDate(now).slice(0, 4));
  const ordered = [...archive.notices].sort(
    (left, right) => left.published_at.localeCompare(right.published_at) || left.id.localeCompare(right.id),
  );
  const timeline = [...ordered].reverse().map((notice) => {
    const action = noticeAction(
      notice,
      ordered.filter((row) => row.published_at < notice.published_at || (row.published_at === notice.published_at && row.id < notice.id)),
    );
    return {
      notice,
      action,
      actionLabel: ACTION_LABEL[action],
      kindLabel: KIND_LABEL[notice.kind],
      windowLabel: windowLabel(notice),
    };
  });
  const active = activeWarnings(archive.notices, now);
  return {
    active,
    status: statusSentence(active),
    year: marginYear(archive.notices, yearNumber),
    recent: recentMargin(archive.notices, now, 30),
    timeline,
    updated: formatLondonDateTimeStamp(new Date(archive.fetched_at)),
    updatedIso: archive.fetched_at,
  };
}
