import { OGL_V3_ATTRIBUTION } from "@/lib/attribution";
import { renderBarChartOg } from "@/lib/og/chart-response";
import { loadOfgemCiCml } from "@/lib/power-cuts/ofgem";
import { reliabilityRank } from "@/lib/power-cuts/reliability";

export const revalidate = 86_400;
export const alt = "Power cut reliability by network";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function ReliabilityOpenGraphImage() {
  const data = loadOfgemCiCml();
  const rows = data ? reliabilityRank(data, "ci", "asc") : [];
  return renderBarChartOg({
    title: "Fewest power cuts",
    subtitle: data ? `Customer interruptions per 100 customers, ${data.year}` : "Ofgem",
    bars: rows.map((row) => ({ label: row.label, value: row.ci })),
    source: OGL_V3_ATTRIBUTION,
  });
}
