import { describe, expect, it } from "vitest";
import { loadOfgemCiCml } from "@/lib/power-cuts/ofgem";
import { reliabilityCsv, reliabilityRank, RELIABILITY_TITLE } from "@/lib/power-cuts/reliability";

describe("power cut reliability", () => {
  it("ranks the fewest interruptions first and does not invent a total", () => {
    const data = loadOfgemCiCml();
    expect(data).not.toBeNull();
    if (!data) {
      return;
    }
    expect(RELIABILITY_TITLE.length).toBeLessThanOrEqual(60);
    const ranked = reliabilityRank(data, "ci", "asc");
    expect(ranked[0]?.name).toBe("London");
    expect(ranked[0]?.ci).toBeLessThan(ranked[1]?.ci ?? Number.POSITIVE_INFINITY);
    const csv = reliabilityCsv(data);
    expect(csv.trim().split("\n")).toHaveLength(data.rows.length + 1);
    expect(csv.toLowerCase()).not.toContain("total");
    const ciSum = data.rows.reduce((sum, row) => sum + row.ci, 0);
    expect(csv).not.toContain(ciSum.toFixed(2));
  });
});
