import { NextResponse } from "next/server";
import { unauthorized } from "@/lib/api-route";
import { isCronAuthorized } from "@/lib/cron-auth";
import { publicJobError, recordJobFailure, recordJobSuccess } from "@/lib/job-health";
import { publishWarningsArchive, readWarningsBlob, WARNINGS_LATEST_PATH } from "@/lib/warnings/blob";
import { fetchSyswarnRange, recentSyswarnWindow } from "@/lib/warnings/fetch";
import { buildArchive, mergeNotices } from "@/lib/warnings/parse";
import { readFixtureArchive } from "@/lib/warnings/reader";
import { revalidateWarnings } from "@/lib/warnings/revalidate";

/**
 * GET /api/cron-warnings
 *
 * Every 15 minutes. One SYSWARN window, merged into the Blob archive.
 * No Tinybird query. Tinybird impact +0. The scheduled success path stays 378.
 */

export const maxDuration = 60;
export const dynamic = "force-dynamic";
export const preferredRegion = "lhr1";

export async function GET(request: Request) {
  if (!isCronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return unauthorized();
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ ok: false, error: "BLOB_READ_WRITE_TOKEN is not set" }, { status: 503 });
  }
  const now = new Date();
  try {
    const stored = await readWarningsBlob(WARNINGS_LATEST_PATH);
    const base = stored ?? readFixtureArchive();
    const window = recentSyswarnWindow(now);
    const incoming = await fetchSyswarnRange(window.from, window.to);
    const archive = buildArchive(mergeNotices(base.notices, incoming), now);
    await publishWarningsArchive(archive, stored);
    revalidateWarnings();
    await recordJobSuccess("cron-warnings", now);
    console.info("[cron-warnings] published", {
      fetchedAt: archive.fetched_at,
      notices: archive.notices.length,
      incoming: incoming.length,
    });
    return NextResponse.json({
      ok: true,
      fetchedAt: archive.fetched_at,
      notices: archive.notices.length,
      incoming: incoming.length,
    });
  } catch (error) {
    const message = publicJobError(error instanceof Error ? error.message : "warnings publish failed");
    await recordJobFailure("cron-warnings", message, now);
    console.error("[cron-warnings] failed", { error: message });
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
