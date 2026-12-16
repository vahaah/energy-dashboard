import Link from "next/link";
import { matchingNavHref, sectionForPath } from "@/lib/site-nav";

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-sm text-label-13 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

export function SiteSectionNav({ path }: { path: string | null }) {
  if (!path) {
    return null;
  }
  const found = sectionForPath(path);
  if (!found || found.section.items.length < 2) {
    return null;
  }
  const current = matchingNavHref(
    path,
    found.section.items.map((item) => item.href),
  );
  const main = found.section.items.filter((item) => !item.dividerBefore);
  const outside = found.section.items.filter((item) => item.dividerBefore);
  const outsideLabel = outside[0]?.dividerBefore;
  return (
    <nav aria-label={found.section.label} className="flex flex-wrap items-center gap-y-1">
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
        {main.map((item) => {
          const itemCurrent = item.href === current;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={itemCurrent ? "page" : undefined}
                className={`${LINK_CLASS} ${
                  itemCurrent
                    ? "font-medium text-gray-1000 underline decoration-2 decoration-gray-1000 underline-offset-[6px]"
                    : "text-gray-900 hover:text-gray-1000"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
      {outsideLabel ? (
        <ul aria-label={outsideLabel} className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <li className="flex items-center">
            <span aria-hidden="true" className="mx-2 h-4 w-px bg-border" />
            <span className="text-xs font-medium tracking-wide text-gray-900 uppercase">{outsideLabel}</span>
          </li>
          {outside.map((item) => {
            const itemCurrent = item.href === current;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={itemCurrent ? "page" : undefined}
                  className={`${LINK_CLASS} ${
                    itemCurrent
                      ? "font-medium text-gray-1000 underline decoration-2 decoration-gray-1000 underline-offset-[6px]"
                      : "text-gray-900 hover:text-gray-1000"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </nav>
  );
}
