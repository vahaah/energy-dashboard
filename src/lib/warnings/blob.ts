import { get, put } from "@vercel/blob";
import { blobReadSignal, readBlobResponse, withBlobReadRetry } from "@/lib/blob-read";
import { readUntilPresent } from "@/lib/blob-readback";
import { warningsArchiveSchema, type WarningsArchive } from "@/lib/warnings/schema";

export const WARNINGS_LATEST_PATH = "warnings/latest.json";
export const WARNINGS_PREVIOUS_PATH = "warnings/previous.json";

export type WarningsPutResult = {
  downloadUrl: string;
};

export type WarningsStore = {
  put(pathname: string, body: string): Promise<WarningsPutResult>;
  get(pathname: string): Promise<string | null>;
  /** Uncached public read. `useCache: false` is ignored for public blobs. */
  readPublished(downloadUrl: string): Promise<string | null>;
};

class VercelWarningsStore implements WarningsStore {
  async put(pathname: string, body: string): Promise<WarningsPutResult> {
    const written = await put(pathname, body, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
      cacheControlMaxAge: 60,
    });
    return { downloadUrl: written.downloadUrl };
  }

  async get(pathname: string): Promise<string | null> {
    const stored = await readBlobResponse(() =>
      get(pathname, { access: "public", useCache: false, abortSignal: blobReadSignal() }),
    );
    return stored?.body ?? null;
  }

  async readPublished(downloadUrl: string): Promise<string | null> {
    return withBlobReadRetry(async () => {
      const response = await fetch(downloadUrl, {
        cache: "no-store",
        signal: blobReadSignal(),
        headers: { accept: "application/json" },
      });
      if (response.status === 404) {
        return null;
      }
      if (!response.ok) {
        throw new Error(`Failed to fetch blob: ${response.status} ${response.statusText}`);
      }
      return await response.text();
    });
  }
}

let storeOverride: WarningsStore | null = null;

export function setWarningsStoreForTests(store: WarningsStore | null): void {
  storeOverride = store;
}

export function warningsStore(): WarningsStore {
  return storeOverride ?? new VercelWarningsStore();
}

export function parseWarningsArchive(body: string): WarningsArchive | null {
  try {
    const parsed = warningsArchiveSchema.safeParse(JSON.parse(body));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function readWarningsBlob(
  pathname: string,
  store: WarningsStore = warningsStore(),
): Promise<WarningsArchive | null> {
  const body = await store.get(pathname);
  if (!body) {
    return null;
  }
  const parsed = parseWarningsArchive(body);
  if (!parsed) {
    throw new Error("warnings archive did not parse");
  }
  return parsed;
}

export async function publishWarningsArchive(
  archive: WarningsArchive,
  previous: WarningsArchive | null,
  store: WarningsStore = warningsStore(),
): Promise<void> {
  const body = JSON.stringify(archive);
  if (previous) {
    await store.put(WARNINGS_PREVIOUS_PATH, JSON.stringify(previous));
  }
  const written = await store.put(WARNINGS_LATEST_PATH, body);
  const readBack = await readUntilPresent(async () => {
    const published = await store.readPublished(written.downloadUrl);
    return published === body ? published : null;
  });
  if (readBack !== body || !parseWarningsArchive(readBack)) {
    throw new Error("warnings latest.json was not readable after publish");
  }
}
