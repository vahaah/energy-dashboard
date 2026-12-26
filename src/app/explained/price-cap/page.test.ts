import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("price cap page", () => {
  it("renders the January 2027 rates from the model, with no pending copy", () => {
    const source = readFileSync(resolve(import.meta.dirname, "./page.tsx"), "utf8");
    expect(source).toContain("export const revalidate = 3600");
    expect(source).toContain('export const dynamic = "force-static"');
    expect(source).toContain("generateMetadata");
    expect(source).toContain("priceCapPageMetadata(new Date())");
    expect(source).not.toContain("export const metadata");
    expect(source).toContain("priceCapPresentation");
    expect(source).toContain("PriceCapRatesSummary");
    expect(source).toContain("PriceCapBillEstimator");
    expect(source).toContain("PriceCapRegionalRates");
    expect(source).toContain("/explained/price-cap/history");
    const summary = readFileSync(
      resolve(process.cwd(), "src/components/price-cap/rates-summary.tsx"),
      "utf8",
    );
    expect(summary).toContain("January 2027 price cap per kWh");
    expect(summary).toContain("january.electricity.unit");
    expect(source).toContain("share=");
    expect(source).toContain("January 2027 energy price cap");
    expect(source).toContain("model.rates");
    expect(source).toContain("vatNote");
    expect(source).not.toMatch(/pending/i);
    expect(source).toContain('href="/methodology"');
    expect(source).toContain("loadCachedPublicPrices");
    expect(source).toContain('loadCachedPublicPrices("1y")');
    expect(source).not.toContain('loadCachedPublicPrices("90d")');
    expect(source).not.toContain("we will update");
    expect(source).not.toContain("within the hour");
    expect(source).not.toContain("January–March 2027 cap is");
    expect(source).not.toMatch(/£1,\d{3}[^\n]{0,40}January 2027/);
  });
});
