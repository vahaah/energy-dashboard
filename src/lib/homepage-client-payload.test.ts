import { describe, expect, it } from "vitest";
import { slimChartSnapshot, slimHomepageClientPayload } from "@/lib/homepage-client-payload";
import type { DashboardPayload } from "@/lib/dashboard-payload-model";
import type { EnergySnapshot } from "@/lib/types";

function snapshot(): EnergySnapshot {
  return {
    timestamp: "2026-12-30 00:00:00",
    carbon_intensity: 45.4,
    carbon_forecast: 38.2,
    carbon_index: "low",
    demand_mw: 27742.6,
    price_gbp_mwh: 12.914,
    price_mid_gbp_mwh: 28.304,
    mid_volume_mwh: 2388.2,
    gen_gas_pct: 8.5,
    gen_coal_pct: 0,
    gen_nuclear_pct: 15.5,
    gen_wind_pct: 70.8,
    gen_solar_pct: 0,
    gen_hydro_pct: 0,
    gen_biomass_pct: 1.2,
    gen_imports_pct: 4,
    gen_other_pct: 0,
    gen_gas_mw: 1000,
    gen_coal_mw: 0,
    gen_nuclear_mw: 2000,
    gen_wind_mw: 9000,
    gen_solar_mw: 0,
    gen_hydro_mw: 0,
    gen_biomass_mw: 200,
    gen_other_mw: 0,
  };
}

describe("homepage client payload", () => {
  it("drops unused snapshot fields and rounds to display precision", () => {
    const slim = slimChartSnapshot(snapshot());
    expect(slim.timestamp).toBe("2026-12-30 00:00:00");
    expect(slim.carbon_intensity).toBe(45);
    expect(slim.demand_mw).toBe(27743);
    expect(slim.price_gbp_mwh).toBe(12.91);
    expect(slim.price_mid_gbp_mwh).toBe(28.3);
    expect(slim).not.toHaveProperty("gen_gas_mw");
    expect(slim).not.toHaveProperty("mid_volume_mwh");
  });

  it("re-compacts generation history before the homepage serialises it", () => {
    const payload = {
      period: "day",
      chartRange: "24h",
      dateResolution: { status: "latest", date: "2026-12-30", today: "2026-12-30", coverageStart: "2025-12-30" },
      facts: {
        empty: false,
        emptyState: null,
        coverageStart: "2025-12-30",
        requestedDate: "2026-12-30",
        isHistorical: false,
        isStale: false,
        stamp: null,
        headerStamp: "stamp",
        carbon: { value: 45, index: "low", definition: "", source: "", periodStartUtc: null },
        demand: { value: 1, definition: "", source: "", periodStartUtc: null },
        price: { value: 1, definition: "", source: "", periodStartUtc: null },
        systemPrice: { value: 1, definition: "", source: "", periodStartUtc: null },
        generationMw: { value: 1, definition: "", source: "", periodStartUtc: null },
        netImportsMw: { value: 1, definition: "", source: "", periodStartUtc: null },
        pumpedStorageMw: { value: 1, definition: "", source: "", periodStartUtc: null },
        shares: [],
        generationRows: [],
        mixSnapshot: snapshot(),
        referenceTimestamp: "2026-12-30 00:00:00",
      },
      snapshots: [snapshot()],
      headlineSnapshots: [],
      generationHistory: [
        { timestamp: "2026-12-30 00:00:00", fuel_type: "wind", generation_mw: 1, source: "fuelinst" },
      ],
      headlineGeneration: [],
      prices: [],
      records: null,
      historicView: null,
      transitionView: null,
      lookAhead: null,
    } as unknown as DashboardPayload;

    const slim = slimHomepageClientPayload(payload);
    expect(slim.generationHistory).toEqual([]);
    expect(slim.packedGeneration?.rows.length).toBe(1);
    expect(slim.snapshots[0]).not.toHaveProperty("gen_wind_mw");
    expect(slim.facts.mixSnapshot).not.toHaveProperty("gen_wind_mw");
  });
});
