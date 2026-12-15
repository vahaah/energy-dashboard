import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FatalError, RetryableError } from "workflow";
import { setBlobReadbackSleepForTests } from "@/lib/blob-readback";
import { resetNesoPaceForTests } from "@/lib/constraints/neso";
import { MemoryTecStore, setTecStoreForTests } from "@/lib/projects/blob";
import {
  fetchTecRegister,
  setNesoFetchSleepForTests,
  tecQuarantineMessage,
  validateTecRegister,
} from "@/lib/projects/publish";

const TEC_HEADER =
  "Project Name,Customer Name,Connection Site,Stage,MW Connected,MW Increase / Decrease,Cumulative Total Capacity (MW),MW Effective From,Project Status,Agreement Type,HOST TO,Plant Type,Project ID,Project Number,Gate";

const TEC_ROW =
  "Alpha Wind,Owner,Site,1,0,10,10,2027-01-01,Scoping,Embedded,NGET,Wind Onshore,P1,PRO-1,1";

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("TEC raw read-back", () => {
  afterEach(() => {
    setTecStoreForTests(null);
    setBlobReadbackSleepForTests(null);
    setNesoFetchSleepForTests(null);
    resetNesoPaceForTests();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("retries a missing extract instead of failing the step on the first miss", async () => {
    setBlobReadbackSleepForTests(async () => undefined);
    let reads = 0;
    const inner = new MemoryTecStore();
    setTecStoreForTests({
      put: (pathname, body, options) => inner.put(pathname, body, options),
      get: async () => {
        reads += 1;
        return null;
      },
      list: (prefix) => inner.list(prefix),
      del: (pathnames) => inner.del(pathnames),
    });

    const error = await validateTecRegister(`sha256:${"ab".repeat(32)}`, new Date("2026-10-21T06:15:00.000Z")).then(
      () => null,
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(RetryableError);
    expect((error as Error).message).toBe("NESO TEC raw body is missing");
    expect(reads).toBe(10);
  });

  it("names the parse reason when a new enum keeps the previous release", async () => {
    const csv = `${TEC_HEADER}\nAlpha,Owner,Site,1,0,10,10,2027-01-01,Mystery,Embedded,NGET,Wind Onshore,P1,PRO-1,1\n`;
    const hash = `sha256:${createHash("sha256").update(csv).digest("hex")}`;
    setTecStoreForTests(new MemoryTecStore());

    const error = await validateTecRegister(hash, new Date("2026-12-14T06:15:00.000Z"), csv, {
      source_url: "https://api.neso.energy/example.csv",
      issued_at: "2026-12-14T12:00:00.000Z",
      resource_name: "TEC Register",
    }).then(
      () => null,
      (caught: unknown) => caught,
    );

    expect(error).toBeInstanceOf(FatalError);
    expect((error as Error).message).toBe(
      "NESO TEC file kept the previous release: TEC project status is not on the allowlist: Mystery",
    );
    expect(tecQuarantineMessage("")).toBe("NESO TEC file kept the previous release");
  });

  it("follows an HTML download page and retries a timed-out CSV", async () => {
    setNesoFetchSleepForTests(async () => undefined);
    setTecStoreForTests(new MemoryTecStore());
    const csv = `${TEC_HEADER}\n${TEC_ROW}\n`;
    const packageBody = {
      result: {
        resources: [
          {
            name: "TEC Register",
            format: "CSV",
            url: "https://api.neso.energy/dataset/tec/resource/tec/download/tec-register.csv",
            last_modified: "2026-12-14T12:00:00.000000",
          },
        ],
      },
    };
    let downloads = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const href = String(url);
        if (href.includes("/api/3/action/package_show")) {
          return jsonResponse(packageBody);
        }
        if (href.includes(".r2.cloudflarestorage.com")) {
          return new Response(csv, { status: 200, headers: { "content-type": "text/csv" } });
        }
        downloads += 1;
        if (downloads === 1) {
          throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
        }
        return new Response(
          '<html><a href="https://files.r2.cloudflarestorage.com/tec.csv?X-Amz-Signature=not-a-secret">file</a></html>',
          { status: 200, headers: { "content-type": "text/html" } },
        );
      }),
    );

    const fetched = await fetchTecRegister(new Date("2026-12-14T06:15:00.000Z"), 1, 0);

    expect(fetched.ok).toBe(true);
    expect(fetched.raw?.startsWith("Project Name,")).toBe(true);
    expect(downloads).toBe(2);
  });
});
