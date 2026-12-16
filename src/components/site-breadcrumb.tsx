import Link from "next/link";

const LINK_CLASS =
  "rounded-sm text-blue-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

export type BreadcrumbItem = {
  href?: string;
  label: string;
};

export function SiteBreadcrumb({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-label-13 text-gray-900">
      <ol className="flex flex-wrap items-center gap-1">
        <li>
          <Link href="/" className={LINK_CLASS}>
            Grid
          </Link>
        </li>
        {items.map((item, index) => {
          const isCurrent = index === items.length - 1;
          return (
            <li key={item.label} className="flex items-center gap-1">
              <span aria-hidden="true">›</span>
              {item.href && !isCurrent ? (
                <Link href={item.href} className={LINK_CLASS}>
                  {item.label}
                </Link>
              ) : (
                <span aria-current={isCurrent ? "page" : undefined}>{item.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
