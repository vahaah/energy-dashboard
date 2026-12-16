import { get, put } from "@vercel/blob";
import { blobReadSignal, readBlobResponse } from "@/lib/blob-read";
import { warningsArchiveSchema, type WarningsArchive } from "@/lib/warnings/schema";

export const WARNINGS_LATEST_PATH = "warnings/latest.json";
export const WARNINGS_PREVIOUS_PATH = "warnings/previous.json";

export function parseWarningsArchive(body: string): WarningsArchive | null {
  try {
    const parsed = warningsArchiveSchema.safeParse(JSON.parse(body));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function readWarningsBlob(pathname: string): Promise<WarningsArchive | null> {
  const stored = await readBlobResponse(() =>
    get(pathname, { access: "public", useCache: false, abortSignal: blobReadSignal() }),
  );
  if (!stored?.body) {
    return null;
  }
  const parsed = parseWarningsArchive(stored.body);
  if (!parsed) {
    throw new Error("warnings archive did not parse");
  }
  return parsed;
}

export async function publishWarningsArchive(
  archive: WarningsArchive,
  previous: WarningsArchive | null,
): Promise<void> {
  const body = JSON.stringify(archive);
  if (previous) {
    await put(WARNINGS_PREVIOUS_PATH, JSON.stringify(previous), {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
  }
  await put(WARNINGS_LATEST_PATH, body, {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
  const readBack = await readWarningsBlob(WARNINGS_LATEST_PATH);
  if (readBack?.fetched_at !== archive.fetched_at || readBack.notices.length !== archive.notices.length) {
    throw new Error("warnings latest.json was not readable after publish");
  }
}
