import { describe, expect, it } from "vitest";
import { resolvePostcode } from "@/lib/postcode/resolve";
import { checkPowerCutsInArea } from "@/lib/power-cuts/check";
import { buildFixtureSnapshot } from "@/lib/power-cuts/fixture";
import { readPostcodeLookupResponse } from "@/lib/power-cuts/lookup";
import { incidentCoversQuery, parseAreaQuery } from "@/lib/power-cuts/match";
import { buildOperatorPageModel, operatorFreshness, operatorSumsReconcile } from "@/lib/power-cuts/operator-model";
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

  it("does not treat a different full postcode as a match just because the sector digit agrees", () => {
    expect(incidentCoversQuery(["DH8 6RD"], parseAreaQuery("DH8 6AA")!)).toBe(false);
    expect(incidentCoversQuery(["DH8 6RD"], parseAreaQuery("DH8 6RD")!)).toBe(true);
    expect(incidentCoversQuery(["DH8 6"], parseAreaQuery("DH8 6AA")!)).toBe(true);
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

  it("marks a carried-forward or aged operator feed as stale and keeps the as-of time", () => {
    const snapshot = buildFixtureSnapshot();
    const current = buildOperatorPageModel("ukpn", snapshot, new Date("2026-10-25T19:20:00.000Z"), null);
    expect(current.freshness).toBe("current");
    expect(current.asOf).toMatch(/25 Oct 2026/);
    expect(current.freshnessDetail).toBeNull();

    const staleSnapshot = {
      ...snapshot,
      sources: {
        ...snapshot.sources,
        ukpn: { ...snapshot.sources.ukpn, status: "stale" as const },
      },
    };
    const stale = buildOperatorPageModel("ukpn", staleSnapshot, new Date("2026-10-25T19:20:00.000Z"), null);
    expect(stale.freshness).toBe("stale");
    expect(stale.asOf).toBe(current.asOf);
    expect(stale.freshnessDetail).toMatch(/not updated/i);
    expect(stale.freshnessDetail).not.toMatch(/\blive\b|real-time/i);

    const aged = operatorFreshness(snapshot.sources.ukpn, snapshot.fetchedAt, new Date("2026-10-25T20:00:00.000Z"));
    expect(aged.state).toBe("stale");
    expect(aged.asOf).toMatch(/25 Oct 2026/);
  });
});

describe("postcode lookup responses", () => {
  it("treats 429 and other non-OK responses as unavailable", async () => {
    const limited = await readPostcodeLookupResponse(
      new Response(JSON.stringify({ error: "rate limited" }), { status: 429 }),
    );
    expect(limited).toEqual({ status: "unavailable", dnoId: null });
    const failed = await readPostcodeLookupResponse(new Response("no", { status: 500 }));
    expect(failed).toEqual({ status: "unavailable", dnoId: null });
    const found = await readPostcodeLookupResponse(
      new Response(JSON.stringify({ status: "found", dno: { id: "ukpn-london" } }), { status: 200 }),
    );
    expect(found).toEqual({ status: "found", dnoId: "ukpn-london" });
    const missing = await readPostcodeLookupResponse(
      new Response(JSON.stringify({ status: "not_found", reason: "unknown" }), { status: 200 }),
    );
    expect(missing).toEqual({ status: "not_found", dnoId: null });
  });

  it("asks the visitor to try again shortly when the lookup is unavailable", () => {
    const result = checkPowerCutsInArea({
      raw: "SW1A 1AA",
      lookup: { status: "unavailable", dnoId: null },
      snapshot: buildFixtureSnapshot(),
      now,
    });
    expect(result.status).toBe("unavailable");
    if (result.status === "unavailable") {
      expect(result.message).toMatch(/try again shortly/i);
      expect(result.message).not.toMatch(/not found/i);
    }
  });
});
