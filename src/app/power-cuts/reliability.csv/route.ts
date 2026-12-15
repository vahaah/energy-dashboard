import { loadOfgemCiCml } from "@/lib/power-cuts/ofgem";
import { reliabilityCsv } from "@/lib/power-cuts/reliability";

export const dynamic = "force-static";
export const revalidate = 86_400;

export function GET() {
  const data = loadOfgemCiCml();
  if (!data) {
    return new Response("Not yet available\n", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  return new Response(reliabilityCsv(data), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="power-cut-reliability.csv"',
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
