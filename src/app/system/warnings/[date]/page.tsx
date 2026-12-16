import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SeoPage } from "@/components/seo-page";
import { Card } from "@/components/ui/card";
import { pageJsonLd } from "@/lib/jsonld";
import { formatLondonDayMonthYear, getLondonDate } from "@/lib/london-time";
import { buildPageMetadata } from "@/lib/page-metadata";
import { SITE_ORIGIN } from "@/lib/site";
import { ACTION_LABEL, KIND_LABEL, WARNINGS_UNAVAILABLE, warningsAttribution } from "@/lib/warnings/copy";
import { formatMw, noticeAction, noticesOnDate } from "@/lib/warnings/model";
import { buildWarningsView, windowLabel } from "@/lib/warnings/present";
import { readFixtureArchive, loadWarningsArchive } from "@/lib/warnings/reader";

export const dynamic = "force-static";
export const dynamicParams = true;
export const revalidate = 900;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export function generateStaticParams(): Array<{ date: string }> {
  const dates = new Set<string>();
  for (const notice of readFixtureArchive().notices) {
    if (notice.period_date) {
      dates.add(notice.period_date);
    }
  }
  return [...dates].sort().map((date) => ({ date }));
}

export async function generateMetadata({ params }: { params: Promise<{ date: string }> }): Promise<Metadata> {
  const { date } = await params;
  if (!DATE.test(date)) {
    return {};
  }
  const title = `Grid warnings on ${formatLondonDayMonthYear(date)} | Grid`;
  return buildPageMetadata({
    title,
    description: `Electricity Margin Notices and other GB grid warnings covering ${formatLondonDayMonthYear(date)}, from Elexon BMRS.`,
    path: `/system/warnings/${date}`,
    imagePath: `/system/warnings/${date}/opengraph-image`,
    imageAlt: title,
  });
}

export default async function WarningDayPage({ params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!DATE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    notFound();
  }
  const now = new Date();
  const loaded = await loadWarningsArchive();
  const attribution = warningsAttribution(now.getUTCFullYear());
  const label = formatLondonDayMonthYear(date);
  const title = `Grid warnings on ${label}`;
  if (loaded.status !== "ready") {
    return (
      <SeoPage
        section="Warnings"
        title={title}
        breadcrumb={[{ label: "System" }, { label: "Warnings", href: "/system/warnings" }, { label }]}
        cite={<p>Notices whose period covers {label}. Times are the London times printed on the notice.</p>}
        citation={`Grid, "${title}", grid.vahaah.com/system/warnings/${date}, accessed ${formatLondonDayMonthYear(getLondonDate(now))}. ${attribution}`}
        share={{ url: `${SITE_ORIGIN}/system/warnings/${date}`, title: `${title} | Grid` }}
        updated={<p className="text-label-13 text-gray-900">{WARNINGS_UNAVAILABLE}</p>}
      >
        <p className="max-w-3xl text-copy-16 text-pretty text-gray-1000" data-warnings-status="unavailable">
          {WARNINGS_UNAVAILABLE}
        </p>
      </SeoPage>
    );
  }
  const archive = loaded.archive;
  const rows = noticesOnDate(archive.notices, date);
  if (rows.length === 0) {
    notFound();
  }
  const view = buildWarningsView(archive, now);
  return (
    <SeoPage
      section="Warnings"
      title={title}
      breadcrumb={[{ label: "System" }, { label: "Warnings", href: "/system/warnings" }, { label }]}
      schema={pageJsonLd({
        name: `${title} | Grid`,
        description: `Warnings covering ${label}.`,
        url: `${SITE_ORIGIN}/system/warnings/${date}`,
        dateModified: rows[rows.length - 1]?.published_at,
        breadcrumbs: [
          { name: "Warnings", item: `${SITE_ORIGIN}/system/warnings` },
          { name: label, item: `${SITE_ORIGIN}/system/warnings/${date}` },
        ],
      })}
      cite={<p>Notices whose period covers {label}. Times are the London times printed on the notice.</p>}
      citation={`Grid, "${title}", grid.vahaah.com/system/warnings/${date}, accessed ${formatLondonDayMonthYear(getLondonDate(now))}. ${attribution}`}
      share={{ url: `${SITE_ORIGIN}/system/warnings/${date}`, title: `${title} | Grid` }}
      updated={
        <p className="text-label-13 text-gray-900">
          Last updated <time dateTime={view.updatedIso}>{view.updated}</time>
        </p>
      }
    >
      <Card title={label}>
        <ol className="flex flex-col gap-4">
          {rows.map((notice) => {
            const action = noticeAction(
              notice,
              archive.notices.filter((row) => row.published_at < notice.published_at),
            );
            return (
              <li key={notice.id} className="min-w-0 border-t border-gray-alpha-400 pt-3 first:border-t-0 first:pt-0">
                <p className="text-label-13 text-gray-900">
                  {ACTION_LABEL[action]} · {KIND_LABEL[notice.kind]}
                </p>
                <p className="mt-1 text-copy-16 text-pretty text-gray-1000">{windowLabel(notice)}</p>
                <p className="mt-1 text-copy-14 text-gray-900">
                  {notice.shortfall_mw == null ? null : `Shortfall ${formatMw(notice.shortfall_mw)} MW. `}
                  {notice.contingency_mw == null ? null : `Contingency ${formatMw(notice.contingency_mw)} MW. `}
                  {notice.constraint_excluded_mw == null
                    ? null
                    : `${formatMw(notice.constraint_excluded_mw)} MW excluded by constraints.`}
                </p>
                <p className="mt-2 max-w-full break-words text-copy-14 whitespace-pre-line text-gray-900">
                  {notice.text.replace(/[ \t]{2,}/g, " ")}
                </p>
              </li>
            );
          })}
        </ol>
      </Card>
      <p className="text-copy-14">
        <Link href="/system/warnings" className="text-blue-700 underline-offset-2 hover:underline">
          All warnings
        </Link>
      </p>
      <p className="text-copy-14 text-gray-900">{attribution}</p>
    </SeoPage>
  );
}
