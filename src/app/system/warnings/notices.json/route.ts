import { NextResponse } from "next/server";
import { API_ERROR_SOURCE_UNAVAILABLE } from "@/lib/api/errors";
import { loadWarningsArchive } from "@/lib/warnings/reader";

export const dynamic = "force-static";
export const revalidate = 900;

export async function GET(): Promise<Response> {
  const loaded = await loadWarningsArchive();
  if (loaded.status !== "ready") {
    return NextResponse.json({ error: API_ERROR_SOURCE_UNAVAILABLE }, { status: 503 });
  }
  return Response.json(loaded.archive, {
    headers: {
      "Cache-Control": "public, max-age=0, s-maxage=900, stale-while-revalidate=86400",
    },
  });
}
