import Link from "next/link";
import { OPERATOR_PAGES } from "@/lib/power-cuts/operators";

const LINK =
  "inline-flex min-h-11 items-center rounded-lg border border-gray-alpha-400 px-3 text-copy-14 text-gray-1000 hover:bg-gray-alpha-100 focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

export function OperatorStrip() {
  return (
    <nav aria-label="By operator" className="flex min-w-0 flex-col gap-3">
      <h2 className="text-heading-16 text-gray-1000">By operator</h2>
      <ul className="flex min-w-0 flex-wrap gap-2">
        {OPERATOR_PAGES.map((page) => (
          <li key={page.path}>
            <Link href={page.path} className={LINK}>
              {page.h1.replace(" power cuts", "")}
            </Link>
          </li>
        ))}
        <li>
          <Link href="/power-cuts/reliability" className={LINK}>
            Reliability
          </Link>
        </li>
      </ul>
    </nav>
  );
}
