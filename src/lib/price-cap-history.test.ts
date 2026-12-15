import { describe, expect, it } from "vitest";
import { JANUARY_2027_PRICE_CAP } from "@/lib/price-cap";
import {
  historyBillBars,
  loadPriceCapHistory,
  priceCapHistoryCsv,
  priceCapHistoryDataDate,
  PRICE_CAP_HISTORY_TITLE,
} from "@/lib/price-cap-history";

describe("price cap history", () => {
  it("keeps the official bill, the guarantee, and blank rates distinct", () => {
    const file = loadPriceCapHistory();
    expect(PRICE_CAP_HISTORY_TITLE.length).toBeLessThanOrEqual(60);
    expect(priceCapHistoryDataDate().toISOString()).toBe("2026-11-25T00:00:00.000Z");
    const latest = file.periods[file.periods.length - 1];
    expect(latest?.cap_level_gbp).toBe(JANUARY_2027_PRICE_CAP?.typicalDualFuelDirectDebitGbp);
    expect(latest?.electricity_unit_p_per_kwh).toBe(JANUARY_2027_PRICE_CAP?.electricity?.unitPencePerKwh);
    expect(latest?.gas_unit_p_per_kwh).toBe(JANUARY_2027_PRICE_CAP?.gas?.unitPencePerKwh);
    for (const period of file.periods) {
      expect(period.cap_level_gbp).toBeGreaterThan(0);
      if (period.mechanism === "energy_price_guarantee") {
        expect(period.cap_in_effect_gbp).toBe(2500);
        expect(period.cap_level_gbp).toBeGreaterThan(period.cap_in_effect_gbp);
      } else {
        expect(period.cap_in_effect_gbp).toBe(period.cap_level_gbp);
      }
    }
    const csv = priceCapHistoryCsv(file);
    expect(csv.split("\n")[0]).toContain("cap_level_gbp,cap_in_effect_gbp");
    expect(csv).toContain("3549,2500,energy_price_guarantee");
    expect(csv).not.toContain(",6049,");
    const early = file.periods[0];
    expect(early?.electricity_unit_p_per_kwh).toBeNull();
    expect(csv).toContain("Jan–Mar 2019,2019-01-01,2019-03-31,1137,1137,price_cap,3100,12000,,,,");
    expect(historyBillBars(file)).toHaveLength(file.periods.length);
  });
});
