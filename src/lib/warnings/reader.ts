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

export type WarningsLoad =
  | { status: "ready"; archive: WarningsArchive }
  | { status: "unavailable" };

/** Fixture only when Blob is not configured. A missing or failed production read is unavailable. */
export function warningsLoad(tokenSet: boolean, remote: WarningsArchive | null, failed: boolean): WarningsLoad {
  if (!tokenSet) {
    return { status: "ready", archive: readFixtureArchive() };
  }
  if (failed || remote == null) {
    return { status: "unavailable" };
  }
  return { status: "ready", archive: remote };
}

export async function loadWarningsArchive(): Promise<WarningsLoad> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return warningsLoad(false, null, false);
  }
  try {
    return warningsLoad(true, await readWarningsBlob(WARNINGS_LATEST_PATH), false);
  } catch (error) {
    console.warn("[warnings] blob read failed", {
      error: error instanceof Error ? error.name : "Error",
    });
    return warningsLoad(true, null, true);
  }
}
