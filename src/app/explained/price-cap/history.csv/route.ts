import { priceCapHistoryCsv } from "@/lib/price-cap-history";

export const dynamic = "force-static";
export const revalidate = 86_400;

export function GET() {
  return new Response(priceCapHistoryCsv(), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="ofgem-price-cap-history.csv"',
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
