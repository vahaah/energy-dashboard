import type { ReactNode } from "react";
import { ShareKit } from "@/components/share-kit";
import { JsonLd } from "@/components/json-ld";
import { SiteBreadcrumb, type BreadcrumbItem } from "@/components/site-breadcrumb";
import { SiteContinue } from "@/components/site-continue";
import { SiteLegalNav } from "@/components/site-legal-nav";
import { SitePageHeader } from "@/components/site-page-header";
import { SitePublicNav } from "@/components/site-public-nav";
import { SiteSectionNav } from "@/components/site-section-nav";
import { PAGE_STACK_CLASS } from "@/components/ui/card";
import { breadcrumbWithSection, pathFromBreadcrumb } from "@/lib/site-nav";

export function SeoPage({
  section,
  title,
  breadcrumb,
  cite,
  citation,
  share,
  updated,
  header,
  lead,
  schema,
  related,
  showContinue = true,
  children,
}: {
  section: string;
  title: string;
  breadcrumb: BreadcrumbItem[];
  cite: ReactNode;
  citation: string;
  share?: {
    url: string;
    title: string;
    embedUrl?: string;
    imageUrl?: string;
    imageFilename?: string;
    sourceLine?: string;
  };
  updated?: ReactNode;
  header?: ReactNode;
  lead?: ReactNode;
  schema?: { "@context": "https://schema.org"; "@graph": Array<Record<string, unknown>> };
  related?: ReactNode;
  showContinue?: boolean;
  children: ReactNode;
}) {
  const path = pathFromBreadcrumb(breadcrumb);
  const crumbs = path ? breadcrumbWithSection(path, breadcrumb) : breadcrumb;
  return (
    <div className="min-h-screen bg-background-100 text-gray-1000">
      {schema ? <JsonLd data={schema} /> : null}
      <SitePageHeader section={section} />
      <main id="content" className={PAGE_STACK_CLASS}>
        <SiteBreadcrumb items={crumbs} />
        <SiteSectionNav path={path} />
        {header ?? (
          <section>
            <h1 className="text-pretty text-heading-32 text-gray-1000">{title}</h1>
            <div className="mt-3 max-w-3xl text-copy-16 text-gray-900">{cite}</div>
          </section>
        )}
        {lead}
        <div className="flex flex-wrap items-center gap-3">
          <ShareKit
            url={share?.url ?? ""}
            title={share?.title ?? title}
            citation={citation}
            embedUrl={share?.embedUrl}
            imageUrl={share?.imageUrl}
            imageFilename={share?.imageFilename}
            sourceLine={share?.sourceLine}
          />
          {updated}
        </div>
        {children}
        <footer className="border-t border-gray-alpha-400 pt-8 pb-4 text-copy-14 text-gray-900">
          {showContinue ? <SiteContinue path={path} /> : null}
          {related ? <div className={showContinue ? "mt-4" : undefined}>{related}</div> : null}
          <SitePublicNav pathname={path ?? "/"} className="mt-4" />
          <SiteLegalNav className="mt-4" />
          <p className="mt-4">
            Made by{" "}
            <a
              href="https://vahaah.com/"
              rel="author"
              className="inline-flex min-h-6 items-center text-blue-700 underline-offset-2 hover:underline"
            >
              Alex Vakhitov
            </a>
            .
          </p>
        </footer>
      </main>
    </div>
  );
}
