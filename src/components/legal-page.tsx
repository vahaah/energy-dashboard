import type { ReactNode } from "react";
import { JsonLd } from "@/components/json-ld";
import { PAGE_STACK_CLASS } from "@/components/ui/card";
import { SiteBreadcrumb } from "@/components/site-breadcrumb";
import { SiteContinue } from "@/components/site-continue";
import { SiteLegalNav } from "@/components/site-legal-nav";
import { SitePageHeader } from "@/components/site-page-header";
import { SitePublicNav } from "@/components/site-public-nav";
import { SiteSectionNav } from "@/components/site-section-nav";
import { breadcrumbWithSection, pathFromBreadcrumb } from "@/lib/site-nav";

export function LegalPage({
  section,
  title,
  lede,
  schema,
  children,
}: {
  section: string;
  title: string;
  lede: string;
  schema?: { "@context": "https://schema.org"; "@graph": Array<Record<string, unknown>> };
  children: ReactNode;
}) {
  const path = pathFromBreadcrumb([{ label: title }]);
  const crumbs = path ? breadcrumbWithSection(path, [{ label: title }]) : [{ label: title }];
  return (
    <div className="min-h-screen bg-background-100 text-gray-1000">
      {schema ? <JsonLd data={schema} /> : null}
      <SitePageHeader section={section} />
      <main id="content" className={PAGE_STACK_CLASS}>
        <SiteBreadcrumb items={crumbs} />
        <SiteSectionNav path={path} />
        <section>
          <p className="text-label-13 text-gray-900">Grid</p>
          <h1 className="mt-1 text-heading-32 text-gray-1000">{title}</h1>
          <p className="mt-3 max-w-3xl text-copy-16 text-gray-900">{lede}</p>
        </section>
        <div className="max-w-3xl space-y-8 text-copy-16 text-gray-900">{children}</div>
        <footer className="border-t border-gray-alpha-400 pt-8 pb-4">
          <SiteContinue path={path ?? "/"} />
          <SitePublicNav pathname={path ?? "/"} className="mt-4" />
          <SiteLegalNav className="mt-4" />
          <p className="mt-4 text-copy-14 text-gray-900">
            Made by{" "}
            <a
              href="https://vahaah.com/"
              rel="author"
              className="inline-flex min-h-11 items-center text-blue-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none"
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

export function LegalSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <h2 className="text-heading-24 text-gray-1000">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}
