import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { buildArchive } from "@/lib/warnings/parse";
import { fetchSyswarnRange } from "@/lib/warnings/fetch";
import { marginYear } from "@/lib/warnings/model";

/**
 * One-off SYSWARN backfill. Default start is 2026-01-01.
 * `--from 2025-01-01` keeps 8 January 2025, the only Electricity Margin Notice before 2026.
 * Writes tests/fixtures/warnings/archive.json. Does not print tokens.
 */

function flag(name: string): string | null {
  const index = process.argv.indexOf(name);
  if (index < 0) {
    return null;
  }
  return process.argv[index + 1] ?? null;
}

async function main(): Promise<void> {
  const fromDay = flag("--from") ?? "2026-01-01";
  const to = new Date();
  const from = new Date(`${fromDay}T00:00:00Z`);
  if (Number.isNaN(from.getTime())) {
    console.error("[warnings:backfill] --from must be YYYY-MM-DD");
    process.exit(1);
  }

  const notices = await fetchSyswarnRange(from, to);
  const archive = buildArchive(notices, to);
  const target = resolve(process.cwd(), "tests/fixtures/warnings/archive.json");
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, `${JSON.stringify(archive, null, 2)}\n`);

  const year = marginYear(notices, 2026);
  const earlier = marginYear(notices, 2025);
  console.info("[warnings:backfill] wrote", {
    from: fromDay,
    notices: notices.length,
    marginNotices2026: year.notices,
    marginDays2026: year.days,
    cancellations2026: year.cancellations,
    first2026: year.firstDate,
    peakExcludedMw: year.peakExcludedMw,
    peakExcludedDate: year.peakExcludedDate,
    marginNotices2025: earlier.notices,
    marginDays2025: earlier.days,
  });
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "backfill failed";
  console.error("[warnings:backfill] failed", message);
  process.exit(1);
});
