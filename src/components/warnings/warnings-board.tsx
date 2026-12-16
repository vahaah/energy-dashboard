import Link from "next/link";
import { SiteContinue } from "@/components/site-continue";
import { Card, CARD_GRID_CLASS } from "@/components/ui/card";
import { NEXT_LINKS } from "@/lib/warnings/copy";
import { formatMw, formatNoticeDate, monthCells } from "@/lib/warnings/model";
import type { WarningsView } from "@/lib/warnings/present";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;
const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"] as const;

function CountCard({
  title,
  value,
  detail,
  marker,
}: {
  title: string;
  value: number;
  detail: string;
  marker: string;
}) {
  return (
    <Card as="article" title={title} size="stat">
      <p data-figure className="font-sans text-heading-32 tabular-nums text-gray-1000">
        <span data-value data-warnings-count={marker}>
          {value}
        </span>
      </p>
      <p className="mt-2 text-copy-14 text-gray-900">{detail}</p>
    </Card>
  );
}

export function WarningsBoard({ view }: { view: WarningsView }) {
  const peak = view.year.peakExcludedMw ?? 1;
  const timelineCount = view.timeline.length;
  const marginMessages = view.year.notices + view.year.cancellations;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Card as="article" title="Status" id="status">
        <p data-warnings-status className="text-heading-16 text-pretty text-gray-1000">
          {view.status}
        </p>
        <p className="mt-3 text-copy-14 text-gray-900">
          Grid checks Elexon BMRS about every 15 minutes. A quiet line means no Electricity Margin Notice, High Risk of
          Demand Reduction notice, Capacity Market Notice or negative-reserve warning is still inside its period.
        </p>
      </Card>

      <section className={CARD_GRID_CLASS}>
        <CountCard
          title={`${view.year.year} margin notices`}
          value={view.year.notices}
          marker="year"
          detail={`On ${view.year.days} days. Revisions are included. ${view.year.cancellations} cancellations are not.`}
        />
        <CountCard
          title="Last 30 days"
          value={view.recent.notices}
          marker="recent"
          detail={`On ${view.recent.days} days. The day is the period the notice covers.`}
        />
      </section>

      <Card title={`Notice days in ${view.year.year}`}>
        <p className="text-copy-14 text-gray-900">
          {view.year.days} days with an Electricity Margin Notice. The cells add up to {view.year.notices} notices.
          {view.year.firstDate ? ` The first is ${formatNoticeDate(view.year.firstDate)}.` : ""}
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" data-chart="notice-days">
          {MONTHS.map((label, index) => {
            const month = index + 1;
            const cells = monthCells(view.year.year, month);
            return (
              <div key={label} className="min-w-0">
                <h3 className="text-label-13 text-gray-900">{label}</h3>
                <div className="mt-2 grid grid-cols-7 gap-1 text-center text-label-12 text-gray-900" aria-hidden="true">
                  {WEEKDAYS.map((day, dayIndex) => (
                    <span key={`${label}-${dayIndex}`}>{day}</span>
                  ))}
                </div>
                <div className="mt-1 grid grid-cols-7 gap-1">
                  {cells.map((cell, cellIndex) => {
                    if (!cell.date) {
                      return <span key={`${label}-empty-${cellIndex}`} className="h-8" />;
                    }
                    const day = view.year.byDay.find((row) => row.date === cell.date);
                    const count = day?.notices ?? 0;
                    const dayNumber = Number(cell.date.slice(8));
                    if (count === 0) {
                      return (
                        <span
                          key={cell.date}
                          className="flex h-8 items-center justify-center rounded-md text-label-12 text-gray-700"
                        >
                          {dayNumber}
                        </span>
                      );
                    }
                    return (
                      <Link
                        key={cell.date}
                        href={`/system/warnings/${cell.date}`}
                        data-notice-count={count}
                        data-notice-date={cell.date}
                        className="flex h-8 items-center justify-center rounded-md bg-gray-1000 text-label-12 text-background-100"
                        aria-label={`${formatNoticeDate(cell.date)}, ${count} ${count === 1 ? "notice" : "notices"}`}
                      >
                        {dayNumber}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title="Generation excluded by constraints">
        <p className="text-copy-14 text-gray-900">
          Peak megawatts the notice said were excluded from the margin that day. Revisions are not added together.
          {view.year.peakExcludedMw != null && view.year.peakExcludedDate
            ? ` The highest is ${formatMw(view.year.peakExcludedMw)} MW on ${formatNoticeDate(view.year.peakExcludedDate)}.`
            : ""}
        </p>
        <ul className="mt-4 flex flex-col gap-3" data-chart="constraint-excluded">
          {view.year.byDay.map((day) => {
            const value = day.excludedPeakMw;
            const width = value == null || peak <= 0 ? 0 : Math.max(2, Math.round((value / peak) * 100));
            return (
              <li key={day.date} className="min-w-0" data-excluded-mw={value ?? ""} data-excluded-date={day.date}>
                <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <Link
                    href={`/system/warnings/${day.date}`}
                    className="text-copy-14 text-blue-700 underline-offset-2 hover:underline"
                  >
                    {formatNoticeDate(day.date)}
                  </Link>
                  <span className="tabular-nums text-copy-14 text-gray-1000">
                    {value == null ? "—" : `${formatMw(value)} MW`}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-sm bg-gray-200" aria-hidden="true">
                  <div className="h-2 rounded-sm bg-gray-1000" style={{ width: `${width}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Every notice">
        <p className="text-copy-14 text-gray-900" data-timeline-count={timelineCount}>
          {timelineCount} warnings in this archive. Electricity Margin Notices in {view.year.year}: {view.year.notices}{" "}
          issued or revised and {view.year.cancellations} cancellations ({marginMessages}). The other{" "}
          {timelineCount - marginMessages} are the 2025 margin notices, Capacity Market Notices and negative-reserve
          warnings.
        </p>
        <ol className="mt-4 flex flex-col gap-4">
          {view.timeline.map((row) => (
            <li key={row.notice.id} className="min-w-0 border-t border-gray-alpha-400 pt-3" data-notice-id={row.notice.id}>
              <p className="text-label-13 text-gray-900">
                <time dateTime={row.notice.published_at}>{row.notice.published_at.slice(0, 16)}Z</time>
                {" · "}
                {row.actionLabel}
                {" · "}
                {row.kindLabel}
              </p>
              <p className="mt-1 text-copy-14 text-pretty text-gray-1000">
                {row.notice.period_date ? (
                  <Link
                    href={`/system/warnings/${row.notice.period_date}`}
                    className="text-blue-700 underline-offset-2 hover:underline"
                  >
                    {row.windowLabel}
                  </Link>
                ) : (
                  row.windowLabel
                )}
                {row.notice.shortfall_mw == null ? "" : `. Shortfall ${formatMw(row.notice.shortfall_mw)} MW`}
                {row.notice.constraint_excluded_mw == null
                  ? ""
                  : `. ${formatMw(row.notice.constraint_excluded_mw)} MW excluded`}
                .
              </p>
            </li>
          ))}
        </ol>
      </Card>

      <Card title="Downloads">
        <ul className="flex flex-col gap-2 text-copy-14">
          <li>
            <Link href="/system/warnings/notices.json" className="text-blue-700 underline-offset-2 hover:underline">
              JSON
            </Link>
          </li>
          <li>
            <Link href="/system/warnings/notices.csv" className="text-blue-700 underline-offset-2 hover:underline">
              CSV
            </Link>
          </li>
          <li>
            <Link href="/system/warnings/feed.xml" className="text-blue-700 underline-offset-2 hover:underline">
              Atom feed
            </Link>
          </li>
        </ul>
      </Card>

      <SiteContinue path="/system/warnings" />
      <nav aria-label="Related">
        <h2 className="text-heading-16 text-gray-1000">Related</h2>
        <ul className="mt-3 flex flex-col gap-2 text-copy-16">
          {NEXT_LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-blue-700 underline-offset-2 hover:underline">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
