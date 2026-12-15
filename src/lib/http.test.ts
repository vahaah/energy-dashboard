import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchJson, HTTP_ATTEMPTS, redactFetchUrl } from "@/lib/http";

const noSleep = async () => undefined;

describe("http fetch helper", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("stays client-safe and does not import Redis or next/server", () => {
    const source = readFileSync(resolve(import.meta.dirname, "./http.ts"), "utf8");
    expect(source).not.toContain("redis-cache");
    expect(source).not.toContain("next/server");
    expect(source).not.toContain("readThroughCache");
    expect(source).toContain("export async function fetchJson");
    expect(source).toContain("AbortSignal.timeout");
    expect(HTTP_ATTEMPTS).toBe(3);
  });

  it("redacts api keys in error urls", () => {
    expect(redactFetchUrl("https://api.eia.gov/v2/seriesid/PET.RBRTE.D?api_key=secret-value&start=2026-12-01")).toBe(
      "https://api.eia.gov/v2/seriesid/PET.RBRTE.D?api_key=[redacted]&start=2026-12-01",
    );
  });

  it("retries a timeout and a 500, and does not retry a 400", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const href = String(url);
        calls.push(href);
        if (href.endsWith("/timeout")) {
          const seen = calls.filter((item) => item.endsWith("/timeout")).length;
          if (seen === 1) {
            throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
          }
        }
        if (href.endsWith("/flaky")) {
          const seen = calls.filter((item) => item.endsWith("/flaky")).length;
          if (seen < HTTP_ATTEMPTS) {
            return new Response("no", { status: 500 });
          }
        }
        if (href.endsWith("/missing")) {
          return new Response("no", { status: 400 });
        }
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      }),
    );

    await expect(fetchJson("https://example.test/timeout", { sleep: noSleep })).resolves.toEqual({ ok: true });
    await expect(fetchJson("https://example.test/flaky", { sleep: noSleep })).resolves.toEqual({ ok: true });
    await expect(fetchJson("https://example.test/missing", { sleep: noSleep })).rejects.toThrow(
      "HTTP 400 for https://example.test/missing",
    );
    expect(calls.filter((item) => item.endsWith("/timeout"))).toHaveLength(2);
    expect(calls.filter((item) => item.endsWith("/flaky"))).toHaveLength(HTTP_ATTEMPTS);
    expect(calls.filter((item) => item.endsWith("/missing"))).toHaveLength(1);
  });
});
