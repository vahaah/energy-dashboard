import { ACTION_LABEL, KIND_LABEL } from "@/lib/warnings/copy";
import { noticeAction } from "@/lib/warnings/model";
import type { WarningNotice } from "@/lib/warnings/schema";

const COLUMNS = [
  "id",
  "published_at",
  "kind",
  "action",
  "period_date",
  "period_from",
  "period_to",
  "period_start",
  "period_end",
  "shortfall_mw",
  "contingency_mw",
  "constraint_excluded_mw",
] as const;

function cell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}

export function warningsCsv(notices: readonly WarningNotice[]): string {
  const lines = [COLUMNS.join(",")];
  notices.forEach((notice, index) => {
    const action = noticeAction(notice, notices.slice(0, index));
    const values = [
      notice.id,
      notice.published_at,
      KIND_LABEL[notice.kind],
      ACTION_LABEL[action],
      notice.period_date ?? "",
      notice.period_from ?? "",
      notice.period_to ?? "",
      notice.period_start ?? "",
      notice.period_end ?? "",
      notice.shortfall_mw == null ? "" : String(notice.shortfall_mw),
      notice.contingency_mw == null ? "" : String(notice.contingency_mw),
      notice.constraint_excluded_mw == null ? "" : String(notice.constraint_excluded_mw),
    ];
    lines.push(values.map(cell).join(","));
  });
  return `${lines.join("\n")}\n`;
}
