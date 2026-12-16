import Link from "next/link";
import { Card } from "@/components/ui/card";
import { WARNINGS_UNAVAILABLE } from "@/lib/warnings/copy";
import type { WarningsView } from "@/lib/warnings/present";

export function WarningsTodayCard({ view }: { view: WarningsView | null }) {
  if (!view) {
    return (
      <Card as="article" title="Grid warnings" size="stat" id="warnings">
        <p className="text-copy-16 text-pretty text-gray-1000" data-warnings-status="unavailable">
          {WARNINGS_UNAVAILABLE}
        </p>
        <p className="mt-3 text-copy-14">
          <Link href="/system/warnings" className="text-blue-700 underline-offset-2 hover:underline">
            Margin notices
          </Link>
        </p>
      </Card>
    );
  }
  return (
    <Card as="article" title="Grid warnings" size="stat" id="warnings">
      <p className="text-copy-16 text-pretty text-gray-1000">{view.status}</p>
      <p className="mt-2 text-copy-14 text-gray-900">
        {view.year.notices} Electricity Margin Notices in {view.year.year}, on {view.year.days} days.{" "}
        {view.recent.notices} in the last 30 days.
      </p>
      <p className="mt-3 text-copy-14">
        <Link href="/system/warnings" className="text-blue-700 underline-offset-2 hover:underline">
          Margin notices
        </Link>
      </p>
    </Card>
  );
}
