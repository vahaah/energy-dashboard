import type { Metadata } from "next";
import Link from "next/link";
import { PriceCapHistoryCharts } from "@/components/charts/price-cap-history-chart";
import { OGL_V3_ATTRIBUTION, OGL_V3_LICENCE_URL } from "@/lib/attribution";
import {
  historyBillBars,
  historyRatePoints,
  loadPriceCapHistory,
  PRICE_CAP_HISTORY_PATH,
} from "@/lib/price-cap-history";

export const dynamic = "force-static";
export const revalidate = 86_400;

export const metadata: Metadata = {
  robots: { index: false, follow: true },
  title: "Ofgem price cap history",
};

export default function PriceCapHistoryEmbed() {
  const file = loadPriceCapHistory();
  return (
    <main className="bg-background-100 p-4 text-gray-1000">
      <h1 className="text-heading-16">Ofgem price cap history</h1>
      <PriceCapHistoryCharts bills={historyBillBars(file)} rates={historyRatePoints(file)} />
      <p className="mt-4 text-copy-14 text-gray-900">
        {OGL_V3_ATTRIBUTION}{" "}
        <a href={OGL_V3_LICENCE_URL} className="text-blue-700 underline-offset-2 hover:underline">
          Open Government Licence v3.0
        </a>
        .{" "}
        <Link href={PRICE_CAP_HISTORY_PATH} className="text-blue-700 underline-offset-2 hover:underline">
          Full history on Grid
        </Link>
      </p>
    </main>
  );
}
