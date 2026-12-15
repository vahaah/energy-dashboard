import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readWarningsBlob, WARNINGS_LATEST_PATH, parseWarningsArchive } from "@/lib/warnings/blob";
import type { WarningsArchive } from "@/lib/warnings/schema";

const FIXTURE = join(process.cwd(), "tests/fixtures/warnings/archive.json");

export function readFixtureArchive(): WarningsArchive {
  const parsed = parseWarningsArchive(readFileSync(FIXTURE, "utf8"));
  if (!parsed) {
    throw new Error("warnings fixture did not parse");
  }
  return parsed;
}

/** Blob when the token is set, otherwise the checked-in backfill. A bad blob read keeps the fixture. */
export async function loadWarningsArchive(): Promise<WarningsArchive> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return readFixtureArchive();
  }
  try {
    const remote = await readWarningsBlob(WARNINGS_LATEST_PATH);
    if (remote && remote.notices.length > 0) {
      return remote;
    }
  } catch (error) {
    console.warn("[warnings] blob read failed", {
      error: error instanceof Error ? error.name : "Error",
    });
  }
  return readFixtureArchive();
}
