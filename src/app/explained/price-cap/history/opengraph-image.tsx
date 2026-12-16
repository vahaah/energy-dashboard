import { renderBarChartOg } from "@/lib/og/chart-response";
import { historyBillBars, loadPriceCapHistory } from "@/lib/price-cap-history";
import { OGL_V3_ATTRIBUTION } from "@/lib/attribution";

export const revalidate = 86_400;
export const alt = "Ofgem price cap history";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function PriceCapHistoryOpenGraphImage() {
  const file = loadPriceCapHistory();
  return renderBarChartOg({
    title: "Ofgem price cap history",
    subtitle: "Typical dual-fuel Direct Debit bill",
    bars: historyBillBars(file).map((bar) => ({ label: bar.label, value: bar.level })),
    source: OGL_V3_ATTRIBUTION,
  });
}
