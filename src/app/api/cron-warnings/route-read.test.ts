import { afterEach, describe, expect, it, vi } from "vitest";

const { readWarningsBlob, publishWarningsArchive } = vi.hoisted(() => ({
  readWarningsBlob: vi.fn(),
  publishWarningsArchive: vi.fn(),
}));

vi.mock("@/lib/warnings/blob", () => ({
  WARNINGS_LATEST_PATH: "warnings/latest.json",
  readWarningsBlob,
  publishWarningsArchive,
}));

import { GET } from "@/app/api/cron-warnings/route";

const SECRET = "cron-test-secret";

describe("GET /api/cron-warnings archive read", () => {
  afterEach(() => {
    delete process.env.CRON_SECRET;
    delete process.env.BLOB_READ_WRITE_TOKEN;
    readWarningsBlob.mockReset();
    publishWarningsArchive.mockReset();
    vi.restoreAllMocks();
  });

  it("aborts when the existing archive cannot be read", async () => {
    process.env.CRON_SECRET = SECRET;
    process.env.BLOB_READ_WRITE_TOKEN = "token";
    readWarningsBlob.mockRejectedValue(new Error("blob down"));
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const response = await GET(
      new Request("http://localhost/api/cron-warnings", {
        headers: { authorization: `Bearer ${SECRET}` },
      }),
    );
    expect(response.status).toBe(500);
    expect(publishWarningsArchive).not.toHaveBeenCalled();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
