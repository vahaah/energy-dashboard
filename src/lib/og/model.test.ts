import { describe, expect, it } from "vitest";
import { GB_GAS_SAP_COMMODITY } from "@/lib/gb-gas-sap";
import type { Generation5min } from "@/lib/types";
import { OG_CACHE_CONTROL, OG_HOURLY_CACHE_CONTROL, OG_SETTLEMENT_CACHE_CONTROL } from "@/lib/site";
import {
  OG_CARBON_SOURCE,
  OG_COMMODITY_SOURCE,
  OG_EYEBROW_SEPARATOR,
  OG_FOOTER,
  OG_GRID_SOURCES,
  OG_PRICE_SOURCE,
  OG_TODAY_SOURCES,
  buildOgCard,
  fixtureOgSnapshot,
  formatOgDayStamp,
  gridEyebrow,
  normalizeOgShares,
  ogCacheControl,
  ogFuelKey,
  ogSampleFilename,
  parseOgVariant,
  realisticOgSnapshot,
  sampleOgVariants,
} from "@/lib/og/model";

describe("og model", () => {
  const snapshot = fixtureOgSnapshot();

  it("parses focus and page variants", () => {
    expect(parseOgVariant({})).toEqual({ kind: "focus", focus: "overview" });
    expect(parseOgVariant({ focus: "price" })).toEqual({ kind: "focus", focus: "price" });
    expect(parseOgVariant({ focus: "bogus" })).toEqual({ kind: "focus", focus: "overview" });
    expect(parseOgVariant({ page: "privacy", focus: "carbon" })).toEqual({
      kind: "page",
      page: "privacy",
    });
  });

  it("calls a 49.6% lead the largest source and prints the reconciled 50", () => {
    const facts = snapshot.facts;
    if (!facts) {
      throw new Error("fixture facts missing");
    }
    const row = (fuelType: string, generationMw: number): Generation5min => ({
      timestamp: "2026-10-10 11:00:00",
      fuel_type: fuelType,
      generation_mw: generationMw,
      source: "fuelinst",
    });
    const card = buildOgCard(
      { kind: "focus", focus: "overview" },
      {
        ...snapshot,
        facts: {
          ...facts,
          generationRows: [row("wind", 4_960), row("ccgt", 2_560), row("nuclear", 2_480)],
        },
      }
    );

    expect(card.title).toContain("largest source");
    expect(card.title).toContain("at 5.0 GW (50%)");
    expect(card.title).not.toContain("most");
  });

  it("builds live headline cards from cached facts only", () => {
    const overview = buildOgCard({ kind: "focus", focus: "overview" }, snapshot);
    expect(overview.cached).toBe(true);
    expect(overview.title).toContain("Wind");
    expect(overview.metrics.some((metric) => metric.label === "Demand")).toBe(true);
    expect(overview.metrics.some((metric) => metric.label === "Carbon")).toBe(true);
    expect(overview.mix[0]?.fuel).toBe("wind");
    expect(overview.metrics.find((metric) => metric.label === "Market")?.hint).toBeUndefined();

    const empty = buildOgCard({ kind: "focus", focus: "overview" }, {
      facts: null,
      records: null,
      prices: null,
    });
    expect(empty.cached).toBe(false);
    expect(empty.stamp).toBe("Cached figures unavailable");
  });

  it("puts OG demand, generation and transfers on the closed half-hour balance", () => {
    const row = (
      fuelType: string,
      generationMw: number,
      source = "fuelinst"
    ): Generation5min => ({
      timestamp: "2026-10-10 11:00:00",
      fuel_type: fuelType,
      generation_mw: generationMw,
      source,
    });
    const facts = snapshot.facts;
    if (!facts) {
      throw new Error("fixture facts missing");
    }
    const balanced = {
      ...snapshot,
      facts: {
        ...facts,
        demand: { ...facts.demand, value: 40_000 },
        generationMw: { ...facts.generationMw, value: 99_000 },
        netImportsMw: { ...facts.netImportsMw, value: 9_000 },
        generationRows: [
          row("ccgt", 20_000),
          row("wind", 8_000),
          row("embedded_wind", 2_000, "neso"),
          row("ps", -1_000),
          row("intfr", 1_500),
          row("intned", -4_500),
        ],
      },
    };

    const demand = "26.0 GW";
    const overview = buildOgCard({ kind: "focus", focus: "overview" }, balanced);
    expect(overview.metrics.find((metric) => metric.label === "Demand")?.value).toBe(demand);
    expect(overview.metrics.find((metric) => metric.label === "Demand")?.hint).toBe("Half-hour balance");
    expect(overview.title).toContain("Gas is supplying most");
    expect(overview.title).toContain("at 20.0 GW (67%)");
    expect(overview.title).toContain("most");
    expect(overview.title).not.toContain("exporting");
    expect(overview.balance?.terms.map((term) => term.label)).toEqual([
      "Generation",
      "Imports",
      "Exports",
      "Storage charging",
      "Demand",
    ]);
    expect(overview.balance?.figurePx).toBe(60);
    expect(overview.balance?.alt).toContain("equals Demand");
    expect(overview.mix[0]?.fuel).toBe("gas");
    expect(overview.mix.find((slice) => slice.fuel === "wind")?.sharePct).toBeCloseTo((10_000 / 30_000) * 100, 5);
    expect(overview.mix.map((slice) => slice.fuel)).not.toContain("imports");

    const transfers = buildOgCard({ kind: "focus", focus: "transfers" }, balanced);
    expect(transfers.title).toBe("Importing 1.5 GW, exporting 4.5 GW");
    expect(transfers.metrics.find((metric) => metric.label === "Generation")?.value).toBe("30.0 GW");
    expect(transfers.metrics.find((metric) => metric.label === "Demand")?.value).toBe(demand);

    const today = buildOgCard({ kind: "page", page: "today" }, balanced);
    expect(today.metrics.find((metric) => metric.label === "Demand")?.value).toBe(demand);
    const price = buildOgCard({ kind: "focus", focus: "price" }, balanced);
    expect(price.metrics.find((metric) => metric.label === "Demand")?.value).toBe(demand);
    const carbon = buildOgCard({ kind: "focus", focus: "carbon" }, balanced);
    expect(carbon.metrics.find((metric) => metric.label === "Demand")?.value).toBe(demand);
    expect(carbon.metrics.find((metric) => metric.label === "Largest source")?.value).toBe("Gas");
    expect(carbon.mix[0]?.fuel).toBe("gas");
    const todayMix = today.mix.map((slice) => slice.fuel);
    expect(todayMix[0]).toBe("gas");
    expect(todayMix).toContain("wind");
  });

  it("normalises a realistic Redis payload so wind, solar and imports appear and sort", () => {
    const live = realisticOgSnapshot();
    const shares = normalizeOgShares(live.facts?.shares ?? []);
    expect(shares[0]?.fuel).toBe("wind");
    expect(shares.map((share) => share.fuel)).toEqual(
      expect.arrayContaining(["wind", "gas", "solar", "biomass"])
    );
    expect(shares.map((share) => share.fuel)).not.toContain("imports");
    expect(shares.find((share) => share.fuel === "wind")?.mw).toBe(13_000);
    expect(shares.find((share) => share.fuel === "solar")?.mw).toBe(1_300);
    expect(shares.reduce((sum, share) => sum + share.sharePct, 0)).toBeCloseTo(100, 5);
    expect(shares.every((share, index) => index === 0 || shares[index - 1]!.sharePct >= share.sharePct)).toBe(
      true
    );

    const overview = buildOgCard({ kind: "focus", focus: "overview" }, live);
    expect(overview.source).toBe(OG_GRID_SOURCES);
    expect(overview.title).toContain("Wind is the largest source");
    expect(overview.title).not.toContain("Biomass is the largest source");
    expect(overview.title).toContain("at 13.0 GW");
    expect(overview.title).not.toContain("importing");
    expect(overview.balance?.periodStamp).toContain("·");
    expect(overview.mix.map((slice) => slice.fuel)).toEqual(shares.map((share) => share.fuel));
    expect(overview.mix.every((slice) => slice.label.length > 0 && slice.label !== slice.fuel)).toBe(true);
    expect(overview.mix.map((slice) => slice.fuel)).toContain("hydro");
    expect(overview.mix.map((slice) => slice.fuel)).toContain("pumped_storage");
    expect(overview.mix.reduce((sum, slice) => sum + slice.sharePct, 0)).toBeCloseTo(100, 5);
    expect(overview.mix.find((slice) => slice.fuel === "gas")?.sharePct).toBeGreaterThan(
      overview.mix.find((slice) => slice.fuel === "biomass")?.sharePct ?? 0
    );

    const generation = buildOgCard({ kind: "focus", focus: "generation" }, live);
    expect(generation.source).toBe(OG_GRID_SOURCES);
    expect(generation.title).toContain("Wind is the largest source");
    expect(generation.mix[0]?.fuel).toBe("wind");

    const carbon = buildOgCard({ kind: "focus", focus: "carbon" }, live);
    expect(carbon.metrics.find((metric) => metric.label === "Largest source")?.value).toBe("Wind");
    expect(carbon.mix[0]?.fuel).toBe("wind");
    expect(carbon.mix.every((slice) => Boolean(slice.label))).toBe(true);
  });

  it("maps Elexon and embedded fuel keys onto display fuels", () => {
    expect(ogFuelKey("WIND")).toBe("wind");
    expect(ogFuelKey("embedded_wind")).toBe("wind");
    expect(ogFuelKey("embedded_solar")).toBe("solar");
    expect(ogFuelKey("ccgt")).toBe("gas");
    expect(ogFuelKey("INTFR")).toBe("imports");
    expect(ogFuelKey("ps")).toBe("pumped_storage");
  });

  it("covers every shareable focus and legal page", () => {
    const names = sampleOgVariants().map(ogSampleFilename);
    expect(names).toEqual([
      "focus-overview.png",
      "focus-generation.png",
      "focus-price.png",
      "focus-transfers.png",
      "focus-commodities.png",
      "focus-records.png",
      "focus-carbon.png",
      "page-records.png",
      "page-privacy.png",
      "page-terms.png",
      "page-data-sources.png",
      "page-today.png",
      "page-price-cap.png",
      "page-methodology.png",
      "page-api.png",
      "page-gas.png",
      "page-gas-system.png",
      "page-map.png",
      "page-assets.png",
      "page-constraints.png",
      "page-balancing.png",
      "page-storage.png",
      "page-whole-energy.png",
      "page-projects.png",
      "page-pipeline.png",
      "page-northern-ireland.png",
      "page-tools.png",
      "page-changes.png",
      "page-directory.png",
      "page-identifiers.png",
      "page-data-health.png",
    ]);

    const price = buildOgCard({ kind: "focus", focus: "price" }, snapshot);
    expect(price.title).toContain("£67/MWh");
    expect(price.source).toBe(OG_PRICE_SOURCE);
    const transfers = buildOgCard({ kind: "focus", focus: "transfers" }, snapshot);
    expect(transfers.title).toContain("Importing");
    expect(transfers.kicker).toBe("Net interconnector flow");
    expect(transfers.kicker).not.toMatch(/ {2}/);
    const commodities = buildOgCard({ kind: "focus", focus: "commodities" }, snapshot);
    expect(commodities.metrics).toHaveLength(3);
    expect(commodities.metrics[0]?.value).toBe("$74.20/bbl");
    expect(commodities.metrics[1]?.value).toBe("$3.12/MMBtu");
    expect(commodities.stamp).toBe("Fri 9 Oct 2026");
    expect(commodities.source).toBe(OG_COMMODITY_SOURCE);
    const records = buildOgCard({ kind: "page", page: "records" }, snapshot);
    expect(records.metrics.some((metric) => metric.label === "Highest wind")).toBe(true);
    expect(records.metrics.find((metric) => metric.label === "Lowest carbon")?.value).toBe(
      "18 gCO₂/kWh"
    );
    const privacy = buildOgCard({ kind: "page", page: "privacy" }, snapshot);
    expect(privacy.title).toBe("Privacy");
  });

  it("attributes Sheffield Solar on pages that use embedded solar", () => {
    const today = buildOgCard({ kind: "page", page: "today" }, snapshot);
    const methodology = buildOgCard({ kind: "page", page: "methodology" }, snapshot);
    const sources = buildOgCard({ kind: "page", page: "data-sources" }, snapshot);
    expect(today.source).toBe(OG_GRID_SOURCES);
    expect(today.source).toContain("Carbon Intensity");
    expect(today.source).toContain("Sheffield Solar PV Live");
    expect(methodology.source).toContain("Sheffield Solar PV Live");
    expect(sources.source).toContain("Sheffield Solar PV Live");
    expect(methodology.source).toContain(OG_GRID_SOURCES);
    expect(sources.stamp).toBeNull();
    expect(methodology.stamp).toBeNull();
  });

  it("peeks live Redis values onto today and gas cards", () => {
    const today = buildOgCard({ kind: "page", page: "today" }, snapshot);
    expect(today.metrics.find((metric) => metric.label === "Demand")?.value).toBe("32.4 GW");
    expect(today.metrics.find((metric) => metric.label === "Wholesale")?.value).toContain("£");
    expect(today.metrics.find((metric) => metric.label === "Carbon")?.value).toContain("g");
    expect(today.mix.length).toBeGreaterThan(0);
    expect(today.metrics.some((metric) => metric.label === "Cadence")).toBe(false);
    expect(today.mix[0]?.fuel).toBe("wind");
    expect(today.source).toBe(OG_TODAY_SOURCES);

    const gas = buildOgCard({ kind: "page", page: "gas" }, snapshot);
    expect(gas.metrics.some((metric) => metric.value.includes("p/therm"))).toBe(true);
    expect(gas.metrics.some((metric) => metric.value.endsWith("/MMBtu"))).toBe(true);
    expect(gas.source).toBe(OG_COMMODITY_SOURCE);
    expect(gas.stamp).toBeNull();
    expect(gas.metrics.find((metric) => metric.label.includes("SAP"))?.hint).toBe("Fri 9 Oct 2026");
    expect(gas.metrics.find((metric) => metric.label.includes("Henry"))?.hint).toBe("Fri 9 Oct 2026");
  });

  it("keeps a separate date on each gas benchmark", () => {
    const gas = buildOgCard(
      { kind: "page", page: "gas" },
      {
        ...snapshot,
        prices: [
          {
            date: "2026-10-10",
            commodity: GB_GAS_SAP_COMMODITY,
            price: 2.4,
            currency: "GBP",
            unit: "p/kWh",
          },
          {
            date: "2026-10-08",
            commodity: "henry_hub_gas",
            price: 3.12,
            currency: "USD",
            unit: "$/MMBTU",
          },
        ],
      }
    );
    expect(gas.stamp).toBeNull();
    expect(gas.metrics.find((metric) => metric.label.includes("SAP"))?.hint).toBe("Sat 10 Oct 2026");
    expect(gas.metrics.find((metric) => metric.label.includes("Henry"))?.hint).toBe("Thu 8 Oct 2026");
  });

  it("drops net exports before share percentages and keeps a net import", () => {
    const exporting = normalizeOgShares([
      { fuel: "wind", mw: 10_000, sharePct: 50 },
      { fuel: "gas", mw: 5_000, sharePct: 25 },
      { fuel: "INTFR", mw: -2_000, sharePct: -10 },
    ]);
    expect(exporting.find((share) => share.fuel === "imports")).toBeUndefined();
    expect(exporting.reduce((sum, share) => sum + share.sharePct, 0)).toBeCloseTo(100, 5);
    expect(exporting.find((share) => share.fuel === "wind")?.sharePct).toBeCloseTo((10_000 / 15_000) * 100, 5);

    const importing = normalizeOgShares([
      { fuel: "wind", mw: 10_000, sharePct: 40 },
      { fuel: "INTFR", mw: 4_000, sharePct: 16 },
      { fuel: "INTNED", mw: -1_000, sharePct: -4 },
    ]);
    expect(importing.find((share) => share.fuel === "imports")).toBeUndefined();
    expect(importing.find((share) => share.fuel === "wind")?.sharePct).toBeCloseTo(100, 5);
    expect(importing.reduce((sum, share) => sum + share.sharePct, 0)).toBeCloseTo(100, 5);
  });

  it("flips the price-cap OG kicker at 00:00 UTC on 1 January 2027", () => {
    const before = buildOgCard(
      { kind: "page", page: "price-cap" },
      snapshot,
      new Date("2026-12-31T23:59:59.000Z"),
    );
    const after = buildOgCard(
      { kind: "page", page: "price-cap" },
      snapshot,
      new Date("2027-01-01T00:00:00.000Z"),
    );
    expect(before.kicker).toContain("In force until 31 December 2026");
    expect(before.kicker).toContain("£1,723");
    expect(after.kicker).toContain("Now in force");
    expect(after.kicker).toContain("£2,166");
    expect(after.kicker).not.toContain("In force until 31 December 2026");
    expect(after.source).toBe("Ofgem");
    expect(after.stamp).toBeTruthy();
  });

  it("caches today and gas for an hour and other images for a day", () => {
    expect(ogCacheControl({ kind: "page", page: "today" })).toBe(OG_HOURLY_CACHE_CONTROL);
    expect(ogCacheControl({ kind: "page", page: "price-cap" })).toBe(OG_HOURLY_CACHE_CONTROL);
    expect(ogCacheControl({ kind: "page", page: "gas" })).toBe(OG_HOURLY_CACHE_CONTROL);
    expect(ogCacheControl({ kind: "page", page: "privacy" })).toBe(OG_CACHE_CONTROL);
    expect(ogCacheControl({ kind: "focus", focus: "overview" })).toBe(OG_SETTLEMENT_CACHE_CONTROL);
    expect(ogCacheControl({ kind: "focus", focus: "generation" })).toBe(OG_SETTLEMENT_CACHE_CONTROL);
    expect(ogCacheControl({ kind: "focus", focus: "carbon" })).toBe(OG_CACHE_CONTROL);
    expect(OG_SETTLEMENT_CACHE_CONTROL).toContain("s-maxage=1800");
    expect(OG_HOURLY_CACHE_CONTROL).toContain("s-maxage=3600");
    expect(OG_CACHE_CONTROL).toContain("s-maxage=86400");
  });

  it("keeps a consistent Grid eyebrow separator and site footer", () => {
    expect(OG_FOOTER).toBe("grid.vahaah.com");
    expect(gridEyebrow("Carbon")).toBe(`Grid${OG_EYEBROW_SEPARATOR}Carbon`);
    expect(buildOgCard({ kind: "focus", focus: "carbon" }, snapshot).eyebrow).toBe("Grid · Carbon");
    expect(buildOgCard({ kind: "focus", focus: "price" }, snapshot).source).toBe(OG_PRICE_SOURCE);
    expect(buildOgCard({ kind: "focus", focus: "carbon" }, snapshot).source).toBe(OG_CARBON_SOURCE);
    const project = buildOgCard(
      {
        kind: "project",
        title: "Eurocell Nickel, High View Road - Solar PV System",
        technology: "Solar PV",
        capacity: "0.6 MW",
        status: "In planning",
        region: "East Midlands",
        source: "Contains public sector information licensed under the Open Government Licence v3.0.",
      },
      snapshot,
    );
    expect(project.eyebrow).toBe("Grid · Projects");
    expect(project.title).toContain("Solar PV");
    expect(project.title).not.toContain("Pv");
    expect(project.metrics).toEqual([
      { label: "Capacity", value: "0.6 MW" },
      { label: "Status", value: "In planning" },
      { label: "Region", value: "East Midlands" },
    ]);
    expect(ogCacheControl({
      kind: "project",
      title: "Eurocell",
      technology: "Solar PV",
      capacity: null,
      status: "In planning",
      region: null,
      source: "Ofgem",
    })).toBe(OG_CACHE_CONTROL);
    expect(formatOgDayStamp("2026-10-12")).toBe("Mon 12 Oct 2026");
  });
});
