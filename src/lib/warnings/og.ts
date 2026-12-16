import { gridEyebrow, type OgCard } from "@/lib/og/model";
import { KIND_LABEL, WARNINGS_UNAVAILABLE } from "@/lib/warnings/copy";
import { formatMw, formatNoticeDate } from "@/lib/warnings/model";
import type { WarningsView } from "@/lib/warnings/present";

export function buildWarningsUnavailableOgCard(): OgCard {
  return {
    eyebrow: gridEyebrow("Warnings"),
    title: "Not yet available",
    kicker: WARNINGS_UNAVAILABLE,
    metrics: [],
    mix: [],
    stamp: null,
    source: "Elexon BMRS",
    cached: false,
  };
}

export function buildWarningsOgCard(view: WarningsView): OgCard {
  return {
    eyebrow: gridEyebrow("Warnings"),
    title: view.active.length === 0 ? "No active grid warnings" : `${KIND_LABEL[view.active[0].notice.kind]} in force`,
    kicker: `${view.year.notices} Electricity Margin Notices in ${view.year.year}, on ${view.year.days} days.`,
    metrics: [
      { label: String(view.year.year), value: String(view.year.notices) },
      { label: "Days", value: String(view.year.days) },
      { label: "30 days", value: String(view.recent.notices) },
    ],
    mix: [],
    stamp: view.updated,
    source: "Elexon BMRS",
    cached: false,
  };
}

export function buildWarningDayOgCard(view: WarningsView, date: string): OgCard {
  const day = view.year.byDay.find((row) => row.date === date);
  const rows = view.timeline.filter((row) => row.notice.period_date === date);
  return {
    eyebrow: gridEyebrow("Warnings"),
    title: formatNoticeDate(date),
    kicker: rows.length === 0 ? "No notice on this day." : rows[0]?.windowLabel ?? null,
    metrics: [
      { label: "Notices", value: String(day?.notices ?? rows.filter((row) => row.action !== "cancellation").length) },
      {
        label: "Excluded",
        value: day?.excludedPeakMw == null ? "—" : `${formatMw(day.excludedPeakMw)} MW`,
      },
    ],
    mix: [],
    stamp: view.updated,
    source: "Elexon BMRS",
    cached: false,
  };
}
