import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

describe("power cuts OG image", () => {
  it("keeps the card on the 15-minute cadence and does not serve a day-old stale image", () => {
    const source = readFileSync(resolve(import.meta.dirname, "./opengraph-image.tsx"), "utf8");
    expect(source).toContain("export const revalidate = 300");
    expect(source).toContain("s-maxage=300, stale-while-revalidate=600");
    expect(source).not.toContain("stale-while-revalidate=86400");
    expect(source).not.toContain("queryPipe");
  });
});
