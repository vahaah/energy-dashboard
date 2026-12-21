import { afterEach, describe, expect, it } from "vitest";
import { setBlobReadbackSleepForTests } from "@/lib/blob-readback";
import {
  publishWarningsArchive,
  setWarningsStoreForTests,
  WARNINGS_LATEST_PATH,
  WARNINGS_PREVIOUS_PATH,
  type WarningsStore,
} from "@/lib/warnings/blob";
import { readFixtureArchive } from "@/lib/warnings/reader";

class MemoryWarningsStore implements WarningsStore {
  readonly files = new Map<string, string>();
  publishedReads = 0;
  staleBody: string | null = null;
  missesBeforeHit = 0;

  async put(pathname: string, body: string): Promise<{ downloadUrl: string }> {
    this.files.set(pathname, body);
    return { downloadUrl: `https://example.public.blob.vercel-storage.com/${pathname}?download=1` };
  }

  async get(pathname: string): Promise<string | null> {
    return this.files.get(pathname) ?? null;
  }

  async readPublished(downloadUrl: string): Promise<string | null> {
    this.publishedReads += 1;
    if (this.publishedReads <= this.missesBeforeHit) {
      return this.staleBody;
    }
    const pathname = new URL(downloadUrl).pathname.replace(/^\//, "");
    return this.files.get(pathname) ?? null;
  }
}

describe("warnings blob publish", () => {
  afterEach(() => {
    setWarningsStoreForTests(null);
    setBlobReadbackSleepForTests(null);
  });

  it("retries a stale CDN body until the published archive is visible", async () => {
    setBlobReadbackSleepForTests(async () => undefined);
    const store = new MemoryWarningsStore();
    const previous = readFixtureArchive();
    store.files.set(WARNINGS_LATEST_PATH, JSON.stringify(previous));
    store.staleBody = JSON.stringify(previous);
    store.missesBeforeHit = 2;
    const next = { ...previous, fetched_at: "2026-12-21T14:30:10.216Z" };

    await publishWarningsArchive(next, previous, store);

    expect(store.files.get(WARNINGS_LATEST_PATH)).toBe(JSON.stringify(next));
    expect(store.files.get(WARNINGS_PREVIOUS_PATH)).toBe(JSON.stringify(previous));
    expect(store.publishedReads).toBe(3);
  });

  it("fails closed when the published archive never becomes readable", async () => {
    setBlobReadbackSleepForTests(async () => undefined);
    const store = new MemoryWarningsStore();
    const previous = readFixtureArchive();
    store.staleBody = JSON.stringify(previous);
    store.missesBeforeHit = 99;
    const next = { ...previous, fetched_at: "2026-12-21T14:45:10.216Z" };

    await expect(publishWarningsArchive(next, previous, store)).rejects.toThrow(
      "warnings latest.json was not readable after publish",
    );
    expect(store.publishedReads).toBe(5);
  });
});
