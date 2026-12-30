import type { Metadata } from "next";
import { NextClick } from "@/components/next-click";
import { OperatorView } from "@/components/power-cuts/operator-view";
import { SeoPage } from "@/components/seo-page";
import { FaqList } from "@/components/ui/faq-list";
import { OFGEM_CI_CML_ATTRIBUTION, OGL_V3_LICENCE_URL } from "@/lib/attribution";
import { pageJsonLd } from "@/lib/jsonld";
import { formatLondonDayMonthYear, getLondonDate } from "@/lib/london-time";
import { buildPageMetadata } from "@/lib/page-metadata";
import { POWER_CUT_CREDITS, POWER_CUTS_CALL_105 } from "@/lib/power-cuts/copy";
import { buildOperatorPageModel } from "@/lib/power-cuts/operator-model";
import { OPERATOR_PAGES, type OperatorPage } from "@/lib/power-cuts/operators";
import { loadOfgemCiCml } from "@/lib/power-cuts/ofgem";
import { publicPowerCutsSnapshot } from "@/lib/power-cuts/model";
import { readCachedPowerCuts } from "@/lib/power-cuts/reader";
import { SITE_ORIGIN } from "@/lib/site";

export function operatorMetadata(page: OperatorPage): Metadata {
  return buildPageMetadata({
    title: page.title,
    description: page.description,
    path: page.path,
    imagePath: `${page.path}/opengraph-image`,
    imageAlt: page.h1,
  });
}

export async function OperatorPowerCutsPage({ page }: { page: OperatorPage }) {
  const now = new Date();
  const snapshot = await readCachedPowerCuts();
  const ofgem = loadOfgemCiCml();
  const publicSnapshot = snapshot ? publicPowerCutsSnapshot(snapshot) : null;
  const model = publicSnapshot ? buildOperatorPageModel(page.operator, publicSnapshot, now, ofgem) : null;
  const faqs = [
    {
      question: `What number do I call for a ${page.h1.replace(" power cuts", "")} power cut?`,
      answer: `${POWER_CUTS_CALL_105}. 105 is free from a landline or a mobile.`,
    },
    {
      question: `Which areas does ${page.h1.replace(" power cuts", "")} cover?`,
      answer: `${page.h1.replace(" power cuts", "")} covers ${page.areas}.`,
    },
    {
      question: "Are these figures a complete picture of every property?",
      answer:
        "No. Grid shows incidents the operator has reported in the latest snapshot, updated every 15 minutes. If your power is off, call 105 even when this page lists no incident for your postcode.",
    },
  ];
  const url = `${SITE_ORIGIN}${page.path}`;
  const credit = POWER_CUT_CREDITS.find((item) => item.operator === page.operator);
  const others = OPERATOR_PAGES.filter((item) => item.path !== page.path);
  return (
    <SeoPage
      section="Power cuts"
      title={page.h1}
      breadcrumb={[{ href: "/power-cuts", label: "Power cuts" }, { label: page.h1.replace(" power cuts", "") }]}
      schema={pageJsonLd({
        name: page.title,
        description: page.description,
        url,
        breadcrumbs: [
          { name: "Grid", item: SITE_ORIGIN },
          { name: "Power cuts", item: `${SITE_ORIGIN}/power-cuts` },
          { name: page.h1.replace(" power cuts", ""), item: url },
        ],
        faqs,
        dateModified: snapshot?.fetchedAt,
        extra: [
          {
            "@type": "Dataset",
            "@id": `${url}#dataset`,
            name: page.h1,
            description: page.description,
            url,
            license: credit?.licenceUrl ?? OGL_V3_LICENCE_URL,
            creator: {
              "@type": "Organization",
              name: credit?.name ?? page.h1,
              ...(credit?.url ? { url: credit.url } : {}),
            },
            isBasedOn: [
              ...(credit
                ? [
                    {
                      "@type": "CreativeWork",
                      name: credit.name,
                      url: credit.url,
                      ...(credit.licenceUrl ? { license: credit.licenceUrl } : {}),
                    },
                  ]
                : []),
              {
                "@type": "CreativeWork",
                name: "Ofgem",
                url: ofgem?.page_url,
                license: OGL_V3_LICENCE_URL,
                creditText: OFGEM_CI_CML_ATTRIBUTION,
              },
            ],
          },
        ],
      })}
      cite={<p>{page.description}</p>}
      citation={`Grid, "${page.h1}", grid.vahaah.com${page.path}, accessed ${formatLondonDayMonthYear(getLondonDate(now))}. ${credit?.attribution ?? ""} ${OFGEM_CI_CML_ATTRIBUTION}`}
      related={
        <NextClick
          links={[
            { href: "/power-cuts", label: "Power cuts", detail: "Reported incidents by network operator." },
            ...others.map((item) => ({
              href: item.path,
              label: item.h1.replace(" power cuts", ""),
              detail: `Reported incidents in ${item.areas}.`,
            })),
            { href: "/power-cuts/reliability", label: "Reliability", detail: "Ofgem interruptions and minutes lost." },
          ]}
        />
      }
    >
      {model ? <OperatorView page={page} model={model} ofgem={ofgem} /> : <p>Not yet available.</p>}
      <FaqList items={faqs} />
    </SeoPage>
  );
}
