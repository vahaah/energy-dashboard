import Link from "next/link";
import { matchingNavHref, SITE_NAV_LINKS, visibleSections } from "@/lib/site-nav";

export { SITE_NAV_LINKS };

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-sm text-label-13 text-blue-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

export function SitePublicNav({
  pathname = "/",
  className = "",
}: {
  pathname?: string;
  className?: string;
}) {
  const sections = visibleSections();
  const current = matchingNavHref(
    pathname,
    sections.flatMap((section) => section.items.map((item) => item.href)),
  );
  return (
    <nav aria-label="Site" className={className}>
      <ul className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-3">
        {sections.map((section) => (
          <li key={section.id} className="min-w-0">
            <p id={`site-footer-${section.id}`} className="text-label-13 text-gray-1000">
              {section.label}
            </p>
            <ul aria-labelledby={`site-footer-${section.id}`} className="mt-1">
              {section.items.map((item) => (
                <li key={item.href}>
                  {item.dividerBefore ? (
                    <p className="pt-3 text-label-12 text-gray-900">{item.dividerBefore}</p>
                  ) : null}
                  <Link
                    href={item.href}
                    aria-current={item.href === current ? "page" : undefined}
                    className={LINK_CLASS}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </nav>
  );
}
