import type { Metadata } from "next";
import { WarningsBoard } from "@/components/warnings/warnings-board";
import { SeoPage } from "@/components/seo-page";
import { datasetOrganisation, pageJsonLd } from "@/lib/jsonld";
import { formatLondonDayMonthYear, getLondonDate } from "@/lib/london-time";
import { buildPageMetadata } from "@/lib/page-metadata";
import { sharePngFilename, shareSourceLine } from "@/lib/share-source";
import { SITE_ORIGIN } from "@/lib/site";
import { ELEXON_BMRS_LICENCE_URL } from "@/lib/attribution";
import {
  WARNINGS_DESCRIPTION,
  WARNINGS_H1,
  WARNINGS_STANDFIRST,
  WARNINGS_TITLE,
  WARNINGS_UNAVAILABLE,
  warningsAttribution,
} from "@/lib/warnings/copy";
import { buildWarningsView } from "@/lib/warnings/present";
import { loadWarningsArchive } from "@/lib/warnings/reader";
import { SYSWARN_URL } from "@/lib/warnings/schema";

export const dynamic = "force-static";
export const revalidate = 900;

const metadataBase = buildPageMetadata({
  title: WARNINGS_TITLE,
  description: WARNINGS_DESCRIPTION,
  path: "/system/warnings",
  imagePath: "/system/warnings/opengraph-image",
  imageAlt: "GB grid warnings",
});

export const metadata: Metadata = {
  ...metadataBase,
  alternates: {
    ...metadataBase.alternates,
    types: {
      "application/atom+xml": `${SITE_ORIGIN}/system/warnings/feed.xml`,
    },
  },
};

export default async function WarningsPage() {
  const now = new Date();
  const loaded = await loadWarningsArchive();
  const attribution = warningsAttribution(now.getUTCFullYear());
  if (loaded.status !== "ready") {
    return (
      <SeoPage
        section="Warnings"
        title={WARNINGS_H1}
        breadcrumb={[{ label: "System" }, { label: "Warnings" }]}
        cite={<p>{WARNINGS_STANDFIRST}</p>}
        citation={`Grid, "GB grid warnings and margin notices", grid.vahaah.com/system/warnings, accessed ${formatLondonDayMonthYear(getLondonDate(now))}. ${attribution}`}
        share={{
          url: `${SITE_ORIGIN}/system/warnings`,
          title: WARNINGS_TITLE,
          imageUrl: "/system/warnings/opengraph-image",
          imageFilename: sharePngFilename("warnings"),
          sourceLine: shareSourceLine("Elexon BMRS", formatLondonDayMonthYear(getLondonDate(now)), "/system/warnings"),
        }}
        updated={<p className="text-label-13 text-gray-900">{WARNINGS_UNAVAILABLE}</p>}
      >
        <p className="max-w-3xl text-copy-16 text-pretty text-gray-1000" data-warnings-status="unavailable">
          {WARNINGS_UNAVAILABLE}
        </p>
        <p className="text-copy-14 text-gray-900">{attribution}</p>
      </SeoPage>
    );
  }
  const archive = loaded.archive;
  const view = buildWarningsView(archive, now);
  return (
    <SeoPage
      section="Warnings"
      title={WARNINGS_H1}
      breadcrumb={[{ label: "System" }, { label: "Warnings" }]}
      schema={pageJsonLd({
        name: WARNINGS_TITLE,
        description: WARNINGS_DESCRIPTION,
        url: `${SITE_ORIGIN}/system/warnings`,
        dateModified: archive.fetched_at,
        breadcrumbs: [
          { name: "System" },
          { name: "Warnings", item: `${SITE_ORIGIN}/system/warnings` },
        ],
        extra: [
          datasetOrganisation(),
          {
            "@type": "Dataset",
            name: "GB electricity system warnings",
            description: WARNINGS_DESCRIPTION,
            url: `${SITE_ORIGIN}/system/warnings`,
            license: ELEXON_BMRS_LICENCE_URL,
            creator: datasetOrganisation(),
            publisher: datasetOrganisation(),
            dateModified: archive.fetched_at,
            temporalCoverage: "2025-01-01/..",
            spatialCoverage: "Great Britain",
            distribution: [
              {
                "@type": "DataDownload",
                encodingFormat: "application/json",
                contentUrl: `${SITE_ORIGIN}/system/warnings/notices.json`,
              },
              {
                "@type": "DataDownload",
                encodingFormat: "text/csv",
                contentUrl: `${SITE_ORIGIN}/system/warnings/notices.csv`,
              },
            ],
            isBasedOn: {
              "@type": "Dataset",
              name: "Elexon BMRS system warnings (SYSWARN)",
              url: SYSWARN_URL,
              creditText: attribution,
              license: ELEXON_BMRS_LICENCE_URL,
              description: "Public system warnings published through the Elexon Insights API.",
            },
          },
        ],
      })}
      cite={<p>{WARNINGS_STANDFIRST}</p>}
      citation={`Grid, "GB grid warnings and margin notices", grid.vahaah.com/system/warnings, accessed ${formatLondonDayMonthYear(getLondonDate(now))}. ${attribution}`}
      share={{
        url: `${SITE_ORIGIN}/system/warnings`,
        title: WARNINGS_TITLE,
        imageUrl: "/system/warnings/opengraph-image",
        imageFilename: sharePngFilename("warnings"),
        sourceLine: shareSourceLine("Elexon BMRS", view.updated, "/system/warnings"),
      }}
      showContinue={false}
      updated={
        <p className="text-label-13 text-gray-900">
          Last updated <time dateTime={view.updatedIso}>{view.updated}</time>
        </p>
      }
    >
      <WarningsBoard view={view} />
      <p className="text-copy-14 text-gray-900">{attribution}</p>
    </SeoPage>
  );
}
