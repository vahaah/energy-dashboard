import type { Metadata } from "next";
import { NextClick } from "@/components/next-click";
import { ReliabilityBoard } from "@/components/power-cuts/reliability-board";
import { SeoPage } from "@/components/seo-page";
import { FaqList } from "@/components/ui/faq-list";
import { OFGEM_CI_CML_ATTRIBUTION, OGL_V3_LICENCE_URL } from "@/lib/attribution";
import { datasetOrganisation, ORGANIZATION_ID, pageJsonLd } from "@/lib/jsonld";
import { formatLondonDayMonthYear } from "@/lib/london-time";
import { buildPageMetadata } from "@/lib/page-metadata";
import { loadOfgemCiCml } from "@/lib/power-cuts/ofgem";
import {
  RELIABILITY_CSV_PATH,
  RELIABILITY_DESCRIPTION,
  RELIABILITY_EMBED_PATH,
  RELIABILITY_H1,
  RELIABILITY_PATH,
  RELIABILITY_TITLE,
} from "@/lib/power-cuts/reliability";
import { ofgemCiCmlDataDate } from "@/lib/sitemap-freshness";
import { SITE_ORIGIN } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = 86_400;

const REVIEWED = "2026-12-15";

const FAQS = [
  {
    question: "What are customer interruptions and customer minutes lost?",
    answer:
      "Customer interruptions count supply interruptions per 100 customers. Customer minutes lost are the minutes without supply per customer. Ofgem publishes both for each distribution licence area. A higher figure is worse.",
  },
  {
    question: "Is this today's power cuts?",
    answer:
      "No. This is Ofgem's 2024/25 regulatory year. Power cuts reported today by network operators are on the power cuts page.",
  },
  {
    question: "Why is there no Great Britain total?",
    answer:
      "Ofgem's published sheet total is not the sum of these licence-area rows. Grid does not add them, and does not show a total that would disagree with the source.",
  },
];

export const metadata: Metadata = buildPageMetadata({
  title: RELIABILITY_TITLE,
  description: RELIABILITY_DESCRIPTION,
  path: RELIABILITY_PATH,
  imagePath: `${RELIABILITY_PATH}/opengraph-image`,
  imageAlt: "Power cut reliability by network",
  modifiedTime: ofgemCiCmlDataDate()?.toISOString(),
});

export default function ReliabilityPage() {
  const data = loadOfgemCiCml();
  const url = `${SITE_ORIGIN}${RELIABILITY_PATH}`;
  return (
    <SeoPage
      section="Power cuts"
      title={RELIABILITY_H1}
      breadcrumb={[{ href: "/power-cuts", label: "Power cuts" }, { label: "Reliability" }]}
      cite={
        <p>
          {data
            ? `Ofgem RIIO-ED2 figures for ${data.year}. Fewer interruptions and fewer minutes lost mean a more reliable network.`
            : "Not yet available."}
        </p>
      }
      citation={`Grid, "Power cut reliability by network", grid.vahaah.com${RELIABILITY_PATH}, reviewed ${formatLondonDayMonthYear(REVIEWED)}. ${OFGEM_CI_CML_ATTRIBUTION}`}
      share={{
        url,
        title: RELIABILITY_TITLE,
        embedUrl: `${SITE_ORIGIN}${RELIABILITY_EMBED_PATH}`,
      }}
      updated={<p className="text-label-13 text-gray-900">Last reviewed {formatLondonDayMonthYear(REVIEWED)}.</p>}
      related={
        <NextClick
          links={[
            { href: "/power-cuts", label: "Power cuts now", detail: "Incidents reported by network operators." },
            { href: "/tools", label: "Tools", detail: "Official outage and network services." },
            { href: "/data-health", label: "Data health", detail: "When each source last published." },
          ]}
        />
      }
      schema={pageJsonLd({
        name: RELIABILITY_TITLE,
        description: RELIABILITY_DESCRIPTION,
        url,
        breadcrumbs: [
          { name: "Grid", item: SITE_ORIGIN },
          { name: "Power cuts", item: `${SITE_ORIGIN}/power-cuts` },
          { name: "Reliability", item: url },
        ],
        faqs: FAQS,
        dateModified: ofgemCiCmlDataDate()?.toISOString(),
        extra: data
          ? [
              datasetOrganisation(),
              {
                "@type": "Dataset",
                "@id": `${url}#dataset`,
                name: "Power cut reliability by network",
                description: RELIABILITY_DESCRIPTION,
                url,
                license: OGL_V3_LICENCE_URL,
                creator: { "@id": ORGANIZATION_ID },
                publisher: { "@id": ORGANIZATION_ID },
                temporalCoverage: data.year,
                distribution: {
                  "@type": "DataDownload",
                  encodingFormat: "text/csv",
                  contentUrl: `${SITE_ORIGIN}${RELIABILITY_CSV_PATH}`,
                },
                isBasedOn: [
                  {
                    "@type": "CreativeWork",
                    name: "RIIO-2 electricity distribution annual report 2024 to 2025",
                    url: data.page_url,
                    license: OGL_V3_LICENCE_URL,
                    creditText: OFGEM_CI_CML_ATTRIBUTION,
                  },
                ],
              },
            ]
          : undefined,
      })}
    >
      {data ? (
        <>
          <p className="max-w-3xl text-copy-14 text-gray-900">
            Published {formatLondonDayMonthYear(data.published)}. {data.note} Customer interruptions are {data.ci_unit}.
            Customer minutes lost are {data.cml_unit}.
          </p>
          <ReliabilityBoard data={data} />
          <p className="text-copy-14 text-gray-900">
            <a href={data.page_url} className="text-blue-700 underline-offset-2 hover:underline">
              {OFGEM_CI_CML_ATTRIBUTION}
            </a>{" "}
            <a href={OGL_V3_LICENCE_URL} className="text-blue-700 underline-offset-2 hover:underline">
              Open Government Licence v3.0
            </a>
            .
          </p>
          <p className="text-copy-14">
            <a href={RELIABILITY_CSV_PATH} className="text-blue-700 underline-offset-2 hover:underline">
              Download CSV
            </a>
          </p>
        </>
      ) : (
        <p>Not yet available.</p>
      )}
      <FaqList items={FAQS} />
    </SeoPage>
  );
}
