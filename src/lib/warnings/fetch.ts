import { fetchBoundedJson } from "@/lib/http/bounded-json";
import { noticesFromRows, type SyswarnRow } from "@/lib/warnings/parse";
import { SYSWARN_URL, type WarningNotice } from "@/lib/warnings/schema";

const STEP_MS = 14 * 24 * 60 * 60 * 1000;

function iso(date: Date): string {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

export async function fetchSyswarnWindow(from: Date, to: Date, fetchImpl?: typeof fetch): Promise<SyswarnRow[]> {
  const url = `${SYSWARN_URL}?publishDateTimeFrom=${encodeURIComponent(iso(from))}&publishDateTimeTo=${encodeURIComponent(iso(to))}`;
  const body = await fetchBoundedJson(url, undefined, fetchImpl);
  if (!body || typeof body !== "object" || !("data" in body) || !Array.isArray(body.data)) {
    throw new Error("SYSWARN response has no data array");
  }
  return body.data as SyswarnRow[];
}

/** One window, then 14-day steps. An empty body is a failure: the feed publishes other warnings every day. */
export async function fetchSyswarnRange(
  from: Date,
  to: Date,
  fetchImpl?: typeof fetch,
): Promise<WarningNotice[]> {
  if (to.getTime() <= from.getTime()) {
    throw new Error("SYSWARN window is empty");
  }
  const rows: SyswarnRow[] = [];
  let cursor = from.getTime();
  const end = to.getTime();
  while (cursor < end) {
    const next = Math.min(cursor + STEP_MS, end);
    const chunk = await fetchSyswarnWindow(new Date(cursor), new Date(next), fetchImpl);
    if (chunk.length === 0 && end - from.getTime() <= 2 * STEP_MS) {
      throw new Error("SYSWARN returned no rows");
    }
    rows.push(...chunk);
    cursor = next;
    if (cursor < end) {
      await new Promise((resolve) => {
        setTimeout(resolve, 300);
      });
    }
  }
  if (rows.length === 0) {
    throw new Error("SYSWARN returned no rows");
  }
  return noticesFromRows(rows);
}

export function recentSyswarnWindow(now: Date): { from: Date; to: Date } {
  return {
    from: new Date(now.getTime() - 36 * 60 * 60 * 1000),
    to: new Date(now.getTime() + 60 * 60 * 1000),
  };
}
