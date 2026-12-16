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
  return (
    <nav aria-label={found.section.label}>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {found.section.items.map((item) => {
          const itemCurrent = item.href === current;
          return (
            <li key={item.href} className="flex flex-wrap items-center gap-x-4">
              {item.dividerBefore ? <span className="text-label-12 text-gray-900">{item.dividerBefore}</span> : null}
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
    </nav>
  );
}
