import type { Metadata } from "next";
import { PriceCapHistoryCharts } from "@/components/charts/price-cap-history-chart";
import { NextClick } from "@/components/next-click";
import { SeoPage } from "@/components/seo-page";
import { FaqList } from "@/components/ui/faq-list";
import { TableScroll } from "@/components/ui/table-scroll";
import { OGL_V3_ATTRIBUTION, OGL_V3_LICENCE_URL } from "@/lib/attribution";
import { datasetOrganisation, ORGANIZATION_ID, pageJsonLd } from "@/lib/jsonld";
import { formatLondonDayMonthYear } from "@/lib/london-time";
import { priceCapPeriodStatus, priceCapPeriodStatusLabel } from "@/lib/price-cap";
import { buildPageMetadata } from "@/lib/page-metadata";
import {
  historyBillBars,
  historyRatePoints,
  historySource,
  loadPriceCapHistory,
  PRICE_CAP_HISTORY_CSV_PATH,
  PRICE_CAP_HISTORY_DESCRIPTION,
  PRICE_CAP_HISTORY_EMBED_PATH,
  PRICE_CAP_HISTORY_H1,
  PRICE_CAP_HISTORY_PATH,
  PRICE_CAP_HISTORY_TITLE,
  priceCapHistoryDataDate,
  priceCapHistoryReviewedLabel,
} from "@/lib/price-cap-history";
import { SITE_ORIGIN } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = 3600;

const FAQS = [
  {
    question: "Why can't every price cap pound figure be compared with the last one?",
    answer:
      "Ofgem changed the typical electricity and gas use behind the annual bill, and from October 2022 to June 2023 the Energy Price Guarantee held a typical bill at £2,500 while the cap Ofgem set was higher. Those are different bases. Grid does not add them.",
  },
  {
    question: "Why are some unit rates blank?",
    answer:
      "This page shows a GB average Direct Debit unit rate only where the cited Ofgem or DESNZ source publishes one. A blank cell is not zero.",
  },
];

export const metadata: Metadata = buildPageMetadata({
  title: PRICE_CAP_HISTORY_TITLE,
  description: PRICE_CAP_HISTORY_DESCRIPTION,
  path: PRICE_CAP_HISTORY_PATH,
  imagePath: `${PRICE_CAP_HISTORY_PATH}/opengraph-image`,
  imageAlt: "Ofgem price cap history",
  modifiedTime: priceCapHistoryDataDate().toISOString(),
});

export default function PriceCapHistoryPage() {
  const now = new Date();
  const file = loadPriceCapHistory();
  const url = `${SITE_ORIGIN}${PRICE_CAP_HISTORY_PATH}`;
  const first = file.periods[0];
  const last = file.periods[file.periods.length - 1];
  return (
    <SeoPage
      section="Explained"
      title={PRICE_CAP_HISTORY_H1}
      breadcrumb={[
        { href: "/explained/price-cap", label: "Price cap" },
        { label: "History" },
      ]}
      cite={
        <p>
          Typical dual-fuel Direct Debit cap since January 2019. The latest figure was announced on{" "}
          {last?.announced_on ? formatLondonDayMonthYear(last.announced_on) : "the date in the table"}.
        </p>
      }
      citation={`Grid, "Ofgem price cap history", grid.vahaah.com${PRICE_CAP_HISTORY_PATH}, reviewed ${priceCapHistoryReviewedLabel()}. ${OGL_V3_ATTRIBUTION}`}
      share={{
        url,
        title: PRICE_CAP_HISTORY_TITLE,
        embedUrl: `${SITE_ORIGIN}${PRICE_CAP_HISTORY_EMBED_PATH}`,
      }}
      updated={<p className="text-label-13 text-gray-900">Last reviewed {priceCapHistoryReviewedLabel()}.</p>}
      related={
        <NextClick
          links={[
            { href: "/explained/price-cap", label: "January 2027 price cap", detail: "The current announced cap and what sets it." },
            { href: "/prices/gas", label: "GB gas price", detail: "The wholesale gas price behind the cap." },
            { href: "/tools", label: "Tools", detail: "Official services for a household bill." },
          ]}
        />
      }
      schema={pageJsonLd({
        name: PRICE_CAP_HISTORY_TITLE,
        description: PRICE_CAP_HISTORY_DESCRIPTION,
        url,
        breadcrumbs: [
          { name: "Grid", item: SITE_ORIGIN },
          { name: "Price cap", item: `${SITE_ORIGIN}/explained/price-cap` },
          { name: "History", item: url },
        ],
        faqs: FAQS,
        dateModified: priceCapHistoryDataDate().toISOString(),
        extra: [
          datasetOrganisation(),
          {
            "@type": "Dataset",
            "@id": `${url}#dataset`,
            name: "Ofgem price cap history",
            description: PRICE_CAP_HISTORY_DESCRIPTION,
            url,
            license: OGL_V3_LICENCE_URL,
            creator: { "@id": ORGANIZATION_ID },
            publisher: { "@id": ORGANIZATION_ID },
            temporalCoverage: `${first?.from ?? ""}/${last?.to ?? ""}`,
            distribution: {
              "@type": "DataDownload",
              encodingFormat: "text/csv",
              contentUrl: `${SITE_ORIGIN}${PRICE_CAP_HISTORY_CSV_PATH}`,
            },
            isBasedOn: file.sources.map((source) => ({
              "@type": "CreativeWork",
              name: source.title,
              url: source.url,
              license: OGL_V3_LICENCE_URL,
              creditText: OGL_V3_ATTRIBUTION,
            })),
          },
        ],
      })}
    >
      <PriceCapHistoryCharts bills={historyBillBars(file)} rates={historyRatePoints(file)} />
      <p className="text-copy-14 text-gray-900">
        <a href={OGL_V3_LICENCE_URL} className="text-blue-700 underline-offset-2 hover:underline">
          {file.licence}
        </a>
        . {file.attribution}
      </p>
      <TableScroll>
        <table className="w-full min-w-[52rem] border-collapse text-left text-copy-14">
          <caption className="sr-only">Ofgem price cap by period, typical bill and unit rates</caption>
          <thead className="text-label-13 text-gray-900">
            <tr>
              <th className="py-2 pr-3 font-medium">Period</th>
              <th className="py-2 pr-3 font-medium">Cap set</th>
              <th className="py-2 pr-3 font-medium">In effect</th>
              <th className="py-2 pr-3 font-medium">Electricity</th>
              <th className="py-2 pr-3 font-medium">Gas</th>
              <th className="py-2 font-medium">Source</th>
            </tr>
          </thead>
          <tbody>
            {file.periods.map((period) => {
              const source = historySource(period.source_id);
              return (
                <tr key={period.from} className="border-t border-gray-alpha-400">
                  <th scope="row" className="py-3 pr-3 text-left font-medium">
                    {period.label}
                    {priceCapPeriodStatusLabel(priceCapPeriodStatus(period.from, period.to, now)) ? (
                      <span className="mt-1 block text-label-12 font-normal text-gray-900">
                        {priceCapPeriodStatusLabel(priceCapPeriodStatus(period.from, period.to, now))}
                      </span>
                    ) : null}
                    <span className="mt-1 block text-label-12 font-normal text-gray-900">
                      {period.electricity_kwh.toLocaleString("en-GB")} kWh electricity, {period.gas_kwh.toLocaleString("en-GB")} kWh gas
                    </span>
                  </th>
                  <td className="py-3 pr-3 tabular-nums">£{period.cap_level_gbp.toLocaleString("en-GB")}</td>
                  <td className="py-3 pr-3 tabular-nums">£{period.cap_in_effect_gbp.toLocaleString("en-GB")}</td>
                  <td className="py-3 pr-3 tabular-nums">{rateLabel(period.electricity_unit_p_per_kwh, period.electricity_standing_p_per_day)}</td>
                  <td className="py-3 pr-3 tabular-nums">{rateLabel(period.gas_unit_p_per_kwh, period.gas_standing_p_per_day)}</td>
                  <td className="py-3">
                    <a href={source.url} className="text-blue-700 underline-offset-2 hover:underline">
                      {source.publisher}
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableScroll>
      <ul className="max-w-3xl list-disc space-y-2 pl-5 text-copy-14 text-gray-900">
        {file.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      <p className="text-copy-14">
        <a href={PRICE_CAP_HISTORY_CSV_PATH} className="text-blue-700 underline-offset-2 hover:underline">
          Download CSV
        </a>
      </p>
      <FaqList items={FAQS} />
    </SeoPage>
  );
}

function rateLabel(unit: number | null, standing: number | null): string {
  if (unit === null) {
    return "—";
  }
  const standingLabel = standing === null ? "" : `, ${standing.toFixed(2)}p/day`;
  return `${unit.toFixed(2)}p/kWh${standingLabel}`;
}
