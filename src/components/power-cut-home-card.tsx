import Link from "next/link";
import { Card } from "@/components/ui/card";
import {
  POWER_CUTS_HOME_PATH,
  POWER_CUTS_HOME_SUMMARY,
  POWER_CUTS_OPERATOR_LINKS,
  POWER_CUTS_RELIABILITY_PATH,
} from "@/lib/power-cut-home-links";

const CHECK_LINK =
  "inline-flex min-h-11 items-center text-copy-14 text-blue-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";
const OPERATOR_LINK =
  "inline-flex min-h-11 max-w-full items-center break-words text-copy-14 text-blue-700 underline-offset-2 hover:underline focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:outline-none";

/** Static links only. `/` must not import the power-cuts reader or MapLibre. */
export function PowerCutsHomeCard() {
  return (
    <Card as="article" title="Power cuts" size="stat" id="power-cuts">
      <p className="text-copy-16 text-pretty text-gray-1000">{POWER_CUTS_HOME_SUMMARY}</p>
      <p className="mt-3">
        <Link href={POWER_CUTS_HOME_PATH} className={CHECK_LINK}>
          Check a postcode
        </Link>
      </p>
      <ul className="mt-1 flex min-w-0 flex-wrap gap-x-4 gap-y-1">
        {POWER_CUTS_OPERATOR_LINKS.map((item) => (
          <li key={item.href} className="min-w-0 max-w-full">
            <Link href={item.href} className={OPERATOR_LINK}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-1">
        <Link href={POWER_CUTS_RELIABILITY_PATH} className={OPERATOR_LINK}>
          Reliability by network
        </Link>
      </p>
    </Card>
  );
}
