import { API_ERROR_SOURCE_UNAVAILABLE } from "@/lib/api/errors";
import { warningsCsv } from "@/lib/warnings/csv";
import { loadWarningsArchive } from "@/lib/warnings/reader";

export const dynamic = "force-static";
export const revalidate = 900;

export async function GET(): Promise<Response> {
  const loaded = await loadWarningsArchive();
  if (loaded.status !== "ready") {
    return new Response(API_ERROR_SOURCE_UNAVAILABLE, { status: 503 });
  }
  return new Response(warningsCsv(loaded.archive.notices), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": "attachment; filename=\"gb-grid-warnings.csv\"",
      "Cache-Control": "public, max-age=0, s-maxage=900, stale-while-revalidate=86400",
    },
  });
}
