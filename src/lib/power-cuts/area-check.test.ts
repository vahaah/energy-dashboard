import { describe, expect, it } from "vitest";
import { resolvePostcode } from "@/lib/postcode/resolve";
import { checkPowerCutsInArea } from "@/lib/power-cuts/check";
import { buildFixtureSnapshot } from "@/lib/power-cuts/fixture";
import { incidentCoversQuery, parseAreaQuery } from "@/lib/power-cuts/match";
import { buildOperatorPageModel, operatorSumsReconcile } from "@/lib/power-cuts/operator-model";
import { loadOfgemCiCml } from "@/lib/power-cuts/ofgem";
import { REPORTING_OPERATORS } from "@/lib/power-cuts/operators";

const now = new Date("2026-10-25T18:00:00.000Z");

async function lookup(raw: string) {
  const result = await resolvePostcode(raw, {
    intensity: async () => ({ state: null, reading: null }),
  });
  if (result.http === 503) {
    return { status: "unavailable" as const, dnoId: null };
  }
  if (result.body.status === "found") {
    return { status: "found" as const, dnoId: result.body.dno?.id ?? null };
  }
  return { status: "not_found" as const, dnoId: null };
}

describe("area query parsing and matching", () => {
  it("accepts a full postcode, a sector and an outward code", () => {
    expect(parseAreaQuery("SW1A 1AA")).toMatchObject({ kind: "full", outward: "SW1A", label: "SW1A 1AA" });
    expect(parseAreaQuery("TW1 3")).toMatchObject({ kind: "sector", outward: "TW1", digit: "3", label: "TW1 3" });
    expect(parseAreaQuery("HU11")).toMatchObject({ kind: "outward", outward: "HU11" });
    expect(parseAreaQuery("not a postcode")).toBeNull();
  });

  it("matches a full postcode to its sector and does not treat SW1 as SW10", () => {
    const tw1 = parseAreaQuery("TW1 1AA");
    const sector = parseAreaQuery("TW1 3");
    const outward = parseAreaQuery("TW1");
    const sw1 = parseAreaQuery("SW1");
    expect(tw1 && incidentCoversQuery(["TW1 1", "TW1 3"], tw1)).toBe(true);
    expect(parseAreaQuery("TW1 2AA") && incidentCoversQuery(["TW1 1", "TW1 3"], parseAreaQuery("TW1 2AA")!)).toBe(false);
    expect(sector && incidentCoversQuery(["TW1 1", "TW1 3"], sector)).toBe(true);
    expect(outward && incidentCoversQuery(["TW1 1", "TW1 3"], outward)).toBe(true);
    expect(sw1 && incidentCoversQuery(["SW10 0AA"], sw1)).toBe(false);
    expect(parseAreaQuery("DH8 6RD") && incidentCoversQuery(["DH8 6RD", "DH8 7PJ"], parseAreaQuery("DH8 6RD")!)).toBe(true);
    expect(parseAreaQuery("DH8") && incidentCoversQuery(["DH8 6RD"], parseAreaQuery("DH8")!)).toBe(true);
  });
});

describe("area checker honesty", () => {
  const snapshot = buildFixtureSnapshot();

  it("reports a matching UK Power Networks incident for TW1 3", async () => {
    const result = checkPowerCutsInArea({
      raw: "TW1 3",
      lookup: await lookup("TW1 3"),
      snapshot,
      now,
    });
    expect(result.status).toBe("affected");
    if (result.status === "affected") {
      expect(result.operator).toBe("ukpn");
      expect(result.incidents[0]?.customersOff).toBe(4);
      expect(result.incidents[0]?.kind).toBe("unplanned");
      expect(result.incidents[0]?.restorationLabel).toMatch(/Estimated restoration/);
      expect(result.headline).not.toMatch(/no power cuts/i);
    }
  });

  it("does not say there are no power cuts for an operator that is not reporting", async () => {
    const manchester = checkPowerCutsInArea({
      raw: "M1 1AE",
      lookup: await lookup("M1 1AE"),
      snapshot,
      now,
    });
    expect(manchester.status).toBe("uncovered");
    if (manchester.status === "uncovered") {
      expect(manchester.operator).toBe("enw");
      expect(manchester.headline).toContain("Electricity North West");
      expect(manchester.headline).toMatch(/not yet included/i);
      expect(manchester.detail).toContain("105");
      expect(manchester.faultUrl).toContain("enwl.co.uk");
      expect(`${manchester.headline} ${manchester.detail}`).not.toMatch(/no power cuts/i);
    }

    const glasgow = checkPowerCutsInArea({
      raw: "G1 1AA",
      lookup: await lookup("G1 1AA"),
      snapshot,
      now,
    });
    expect(glasgow.status).toBe("uncovered");
    if (glasgow.status === "uncovered") {
      expect(glasgow.operator).toBe("spen");
      expect(`${glasgow.headline} ${glasgow.detail}`).not.toMatch(/no power cuts/i);
    }

    const southampton = checkPowerCutsInArea({
      raw: "SO14 1AA",
      lookup: await lookup("SO14 1AA"),
      snapshot,
      now,
    });
    expect(southampton.status).toBe("uncovered");
    if (southampton.status === "uncovered") {
      expect(southampton.operator).toBe("ssen");
      expect(southampton.headline).toMatch(/not included/i);
    }

    const belfast = checkPowerCutsInArea({
      raw: "BT1 1AA",
      lookup: { status: "not_found", dnoId: null },
      snapshot,
      now,
    });
    expect(belfast.status).toBe("uncovered");
    if (belfast.status === "uncovered") {
      expect(belfast.operator).toBe("nie");
      expect(belfast.emergency).toBe("03457 643 643");
      expect(`${belfast.headline} ${belfast.detail}`).not.toMatch(/no power cuts/i);
    }
  });

  it("says no listed incident only when the covering operator is reporting", async () => {
    const result = checkPowerCutsInArea({
      raw: "SW1A 1AA",
      lookup: await lookup("SW1A 1AA"),
      snapshot,
      now,
    });
    expect(result.status).toBe("clear");
    if (result.status === "clear") {
      expect(result.operator).toBe("ukpn");
      expect(result.headline).toContain("No reported incident");
      expect(result.detail).toContain("call 105");
    }
  });

  it("resolves an outward code through the postcode lookup", async () => {
    const found = await resolvePostcode("HU11", {
      intensity: async () => ({ state: null, reading: null }),
    });
    expect(found.body).toMatchObject({ status: "found", dno: { id: "npg-yorkshire" } });
    const result = checkPowerCutsInArea({
      raw: "HU11",
      lookup: await lookup("HU11"),
      snapshot,
      now,
    });
    expect(result.status).toBe("clear");
    if (result.status === "clear") {
      expect(result.operator).toBe("npg");
    }
  });
});

describe("operator page sums", () => {
  it("reconciles incidents, planned and unplanned, and displayed customers", () => {
    const snapshot = buildFixtureSnapshot();
    const ofgem = loadOfgemCiCml();
    for (const operator of REPORTING_OPERATORS) {
      const model = buildOperatorPageModel(operator, snapshot, now, ofgem);
      expect(operatorSumsReconcile(model)).toBe(true);
      expect(model.unplanned + model.planned).toBe(model.incidents);
      expect(model.rows.reduce((sum, row) => sum + row.incidents, 0)).toBe(model.incidents);
      expect(model.ofgem.length).toBeGreaterThan(0);
      expect(model.answer).not.toMatch(/\blive\b/i);
      expect(model.answer).not.toMatch(/real-time/i);
    }
  });
});
