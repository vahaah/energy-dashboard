import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { SeoPage } from "@/components/seo-page";
import { SiteFaq } from "@/components/site-faq";
import { pageJsonLd } from "@/lib/jsonld";
import { formatLondonDayMonthYear, getLondonDate } from "@/lib/london-time";
import { buildPageMetadata } from "@/lib/page-metadata";
import { SITE_ORIGIN } from "@/lib/site";
import {
  EXPLAINER_DESCRIPTION,
  EXPLAINER_H1,
  EXPLAINER_STANDFIRST,
  EXPLAINER_TITLE,
  WARNINGS_UNAVAILABLE,
  WINTER_OUTLOOK_DOCUMENT,
  WINTER_OUTLOOK_URL,
  warningsAttribution,
} from "@/lib/warnings/copy";
import { formatMw, formatNoticeDate } from "@/lib/warnings/model";
import { buildWarningsView } from "@/lib/warnings/present";
import { loadWarningsArchive } from "@/lib/warnings/reader";

export const dynamic = "force-static";
export const revalidate = 86_400;

export const metadata: Metadata = buildPageMetadata({
  title: EXPLAINER_TITLE,
  description: EXPLAINER_DESCRIPTION,
  path: "/explained/grid-margin-notices",
  imagePath: "/explained/grid-margin-notices/opengraph-image",
  imageAlt: EXPLAINER_TITLE,
});

export default async function GridMarginNoticesPage() {
  const now = new Date();
  const loaded = await loadWarningsArchive();
  const view = loaded.status === "ready" ? buildWarningsView(loaded.archive, now) : null;
  const attribution = warningsAttribution(now.getUTCFullYear());
  const peak =
    view && view.year.peakExcludedMw != null && view.year.peakExcludedDate
      ? `${formatMw(view.year.peakExcludedMw)} MW on ${formatNoticeDate(view.year.peakExcludedDate)}`
      : null;
  const countAnswer = view
    ? `In ${view.year.year} so far there are ${view.year.notices} Electricity Margin Notices, including revisions, on ${view.year.days} days${view.year.firstDate ? `, the first on ${formatNoticeDate(view.year.firstDate)}` : ""}. ${view.year.cancellations} cancellations sit alongside them and are not in that count. The last 30 days cover ${view.recent.notices} notices on ${view.recent.days} days. BMRS also holds three notices for 8 January 2025, then a cancellation. The 2021 to 2024 responses contain no Electricity Margin Notice.`
    : WARNINGS_UNAVAILABLE;
  const faqs = [
    {
      question: "What is an Electricity Margin Notice?",
      answer:
        "It is a message from the National Energy System Operator, published on Elexon BMRS, asking the market for a larger cushion between demand and the generation that can actually run. NESO's own text says it does not mean there is not enough generation to meet demand.",
    },
    {
      question: "Is it a blackout warning?",
      answer:
        "No. NESO says an Electricity Margin Notice does not signal that blackouts are imminent. It is a routine tool used in the last hours before real time. A later, separate notice would be needed before controlled demand reduction.",
    },
    {
      question: "Why do constraints show up in the notice?",
      answer:
        "The notice states how much generation is excluded from the margin because of system constraints. That plant may be available, but it cannot all reach the demand. The megawatts are the ones NESO printed. They are not a second estimate.",
    },
    {
      question: "What did the Winter Outlook say for 2026/27?",
      answer:
        "NESO's Winter Outlook 2026/27, published on 23 October 2026, puts the base-case de-rated margin at 5.9 GW, 9.5% of average cold-spell peak demand. The highest daily demand is most likely from mid-December to early February, excluding the Christmas period. NESO also says days when it may use system notices are most likely in December or January, excluding Christmas. The de-rated margin is a seasonal figure, not a forecast of the smallest surplus on a particular day.",
    },
    {
      question: "How many notices has BMRS published?",
      answer: countAnswer,
    },
  ];
  const schema = pageJsonLd({
    name: EXPLAINER_TITLE,
    description: EXPLAINER_DESCRIPTION,
    url: `${SITE_ORIGIN}/explained/grid-margin-notices`,
    breadcrumbs: [
      { name: "Explained" },
      { name: "Margin notices", item: `${SITE_ORIGIN}/explained/grid-margin-notices` },
    ],
    faqs,
  });
  return (
    <>
      <JsonLd data={schema} />
      <SeoPage
        section="Explained"
        title={EXPLAINER_H1}
        breadcrumb={[{ label: "Explained" }, { label: "Margin notices" }]}
        cite={<p>{EXPLAINER_STANDFIRST}</p>}
        citation={`Grid, "Grid margin notices explained", grid.vahaah.com/explained/grid-margin-notices, accessed ${formatLondonDayMonthYear(getLondonDate(now))}. ${attribution} NESO Winter Outlook 2026/27.`}
        share={{ url: `${SITE_ORIGIN}/explained/grid-margin-notices`, title: EXPLAINER_TITLE }}
        updated={
          view ? (
            <p className="text-label-13 text-gray-900">
              Last updated <time dateTime={view.updatedIso}>{view.updated}</time>
            </p>
          ) : (
            <p className="text-label-13 text-gray-900">{WARNINGS_UNAVAILABLE}</p>
          )
        }
      >
        <section>
          <h2 className="text-heading-24 text-gray-1000">What the notice is</h2>
          <p className="mt-2 max-w-3xl text-copy-16 text-gray-900">
            An Electricity Margin Notice is NESO asking trading points, control points and interconnected operators for
            any extra megawatts, and asking suppliers what demand they can control. The text names the hours it covers,
            a shortfall in megawatts, a contingency requirement, and how much generation is left out of the margin
            because of constraints.
          </p>
          <p className="mt-3 max-w-3xl text-copy-16 text-gray-900">
            A later message for the same day, with a new shortfall or a new window, is a revision. A cancellation says
            the warning has been withdrawn. High Risk of Demand Reduction is a different, stronger notice. None is in
            this archive. A Capacity Market Notice is a market rule, not the same document.
          </p>
        </section>
        <section>
          <h2 className="text-heading-24 text-gray-1000">What it is not</h2>
          <p className="mt-2 max-w-3xl text-copy-16 text-gray-900">
            NESO prints an information note on the notice: it is a signal that they want a greater safety cushion
            between demand and available supply. It does not signal that blackouts are imminent, or that there is not
            enough generation to meet current demand. A headline about the lights does not change that wording.
          </p>
        </section>
        <section>
          <h2 className="text-heading-24 text-gray-1000">Constraints</h2>
          <p className="mt-2 max-w-3xl text-copy-16 text-gray-900">
            The excluded megawatts are generation NESO is not counting towards the margin because the network cannot
            use it all.{" "}
            {view && peak
              ? `In ${view.year.year} the highest figure on a notice is ${peak}.`
              : "The figure is the one printed on the notice."}{" "}
            That is a statement about one period, not an annual total. Constraint cost, which is a different series and
            lags the day it describes, is
            on{" "}
            <Link href="/system/constraints" className="text-blue-700 underline-offset-2 hover:underline">
              the constraints page
            </Link>
            .
          </p>
        </section>
        <section>
          <h2 className="text-heading-24 text-gray-1000">Winter Outlook 2026/27</h2>
          <p className="mt-2 max-w-3xl text-copy-16 text-gray-900">
            NESO&apos;s{" "}
            <a href={WINTER_OUTLOOK_URL} className="text-blue-700 underline-offset-2 hover:underline">
              Winter Outlook 2026/27
            </a>{" "}
            puts the base-case de-rated margin at 5.9 GW, 9.5% of average cold-spell peak demand, with a loss of load
            expectation below 0.1 hours a year. The highest daily demand is most likely from mid-December to early
            February, excluding the Christmas period. NESO says days when standard tools, including system notices, may
            be used are most likely in December or January, excluding Christmas. The de-rated margin is for the season.
            It is not the surplus on a single evening. The{" "}
            <a href={WINTER_OUTLOOK_DOCUMENT} className="text-blue-700 underline-offset-2 hover:underline">
              report
            </a>{" "}
            was published on 23 October 2026.
          </p>
        </section>
        <section>
          <h2 className="text-heading-24 text-gray-1000">What BMRS holds</h2>
          <p className="mt-2 max-w-3xl text-copy-16 text-gray-900">
            {view
              ? `In ${view.year.year} so far, BMRS has ${view.year.notices} Electricity Margin Notices, including revisions, on ${view.year.days} days${view.year.firstDate ? `, starting ${formatNoticeDate(view.year.firstDate)}` : ""}. The last 30 days account for ${view.recent.notices} of them, on ${view.recent.days} days. 8 January 2025 also has three notices and a cancellation. A check of the 2021 to 2024 SYSWARN responses found no Electricity Margin Notice.`
              : WARNINGS_UNAVAILABLE}{" "}
            The list,
            the day pages and the downloads are on{" "}
            <Link href="/system/warnings" className="text-blue-700 underline-offset-2 hover:underline">
              grid warnings
            </Link>
            .
          </p>
        </section>
        <SiteFaq items={faqs} />
        <p className="text-copy-14 text-gray-900">{attribution}</p>
      </SeoPage>
    </>
  );
}
