import type { Metadata } from "next";
import Link from "next/link";
import { PipelineFrame } from "@/components/pipeline/pipeline-frame";
import { SeoPage } from "@/components/seo-page";
import { FaqList } from "@/components/ui/faq-list";
import { pageJsonLd } from "@/lib/jsonld";
import { pipelineFaqs } from "@/lib/pipeline/faq";
import { SITE_ORIGIN } from "@/lib/site";
import { formatLondonDayMonthYear, getLondonDate } from "@/lib/london-time";
import { buildPageMetadata } from "@/lib/page-metadata";
import {
  PIPELINE_CREDIT,
  PIPELINE_DESCRIPTION,
  PIPELINE_H1,
  PIPELINE_PATH,
  PIPELINE_TITLE,
} from "@/lib/pipeline/copy";
import { pipelineEditionStale, pipelinePublicationDay } from "@/lib/pipeline/freshness";
import { PIPELINE_LIST_DEFAULT, pipelineFacets, selectPipelineRows } from "@/lib/pipeline/list";
import { loadPipelineCatalogue } from "@/lib/pipeline/load";

export const dynamic = "force-static";
export const revalidate = 86400;

export const metadata: Metadata = buildPageMetadata({
  title: PIPELINE_TITLE,
  description: PIPELINE_DESCRIPTION,
  path: PIPELINE_PATH,
  imagePath: "/pipeline/opengraph-image",
  imageAlt: PIPELINE_TITLE,
});

export default function PipelinePage() {
  const catalogue = loadPipelineCatalogue();
  const now = new Date();
  const stale = pipelineEditionStale(pipelinePublicationDay(catalogue.edition), now);
  const faqs = pipelineFaqs(catalogue.figures, catalogue.edition.edition);
  const list = selectPipelineRows(catalogue.figures.table, PIPELINE_LIST_DEFAULT);
  const facets = pipelineFacets(catalogue.figures.table);
  const figures = { ...catalogue.figures, table: [] };
  return (
    <SeoPage
      section="Pipeline"
      title={PIPELINE_H1}
      breadcrumb={[{ label: "Pipeline" }]}
      schema={pageJsonLd({
        name: PIPELINE_TITLE,
        description: PIPELINE_DESCRIPTION,
        url: `${SITE_ORIGIN}${PIPELINE_PATH}`,
        breadcrumbs: [{ name: "Pipeline", item: `${SITE_ORIGIN}${PIPELINE_PATH}` }],
        faqs,
      })}
      cite={<p>{PIPELINE_DESCRIPTION}</p>}
      citation={`Grid, "What's in GB's pipeline of new energy projects?", grid.vahaah.com/pipeline, accessed ${formatLondonDayMonthYear(getLondonDate(now))}. ${PIPELINE_CREDIT}.`}
      header={
        <section>
          <p className="text-label-12 text-gray-900">Pipeline</p>
          <h1 className="mt-2 text-heading-32 text-gray-1000">{PIPELINE_H1}</h1>
          <p className="mt-3 text-copy-14 text-gray-900">
            <Link href="/projects" className="text-blue-700 underline-offset-2 hover:underline">
              Projects
            </Link>
            {" · "}
            <Link href="/assets" className="text-blue-700 underline-offset-2 hover:underline">
              Operating stations
            </Link>
          </p>
        </section>
      }
    >
      <PipelineFrame
        figures={figures}
        stamp={catalogue.stamp}
        stale={stale}
        unavailable={catalogue.unavailable}
        pagedRows={list.rows}
        facets={{ ...facets, total: list.total, pages: list.pages }}
      />
      <FaqList items={faqs} />
    </SeoPage>
  );
}
