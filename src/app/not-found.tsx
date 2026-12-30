import type { Metadata } from "next";
import { SiteContinue } from "@/components/site-continue";
import { SiteLegalNav } from "@/components/site-legal-nav";
import { SitePageHeader } from "@/components/site-page-header";
import { SitePublicNav } from "@/components/site-public-nav";
import { PAGE_STACK_CLASS } from "@/components/ui/card";
import { NOT_FOUND_DESCRIPTION } from "@/lib/page-metadata";

const NOT_FOUND_TITLE = "Page not found | Grid";

export const metadata: Metadata = {
  title: NOT_FOUND_TITLE,
  description: NOT_FOUND_DESCRIPTION,
  robots: { index: false, follow: true },
  alternates: { canonical: null },
  openGraph: {
    title: NOT_FOUND_TITLE,
    description: NOT_FOUND_DESCRIPTION,
  },
  twitter: {
    title: NOT_FOUND_TITLE,
    description: NOT_FOUND_DESCRIPTION,
  },
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background-100 text-gray-1000">
      <SitePageHeader section="Not found" />
      <main id="content" className={PAGE_STACK_CLASS}>
        <h1 className="text-heading-32 text-gray-1000">This page is not on Grid</h1>
        <p className="max-w-3xl text-copy-16 text-gray-900">
          The address may be mistyped, or the page may have moved. Pick a section below.
        </p>
        <SiteContinue path="/" />
        <SitePublicNav />
        <SiteLegalNav />
      </main>
    </div>
  );
}
